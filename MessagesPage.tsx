import { useEffect, useRef, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, Loader2, ArrowLeft, MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { formatPrice, type Conversation, type Message, type Profile } from '@/lib/types';

export function MessagesPage() {
  const { session, profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const activeId = params.get('conv');

  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    if (!session) return;
    const { data } = await supabase
      .from('conversations')
      .select(`*,
        property:properties(id, title, price, listing_type, images, city_name),
        client:profiles!conversations_client_id_fkey(id, full_name, avatar_url),
        owner:profiles!conversations_owner_id_fkey(id, full_name, avatar_url)
      `)
      .or(`client_id.eq.${session.user.id},owner_id.eq.${session.user.id}`)
      .order('created_at', { ascending: false });
    setConversations((data as unknown as Conversation[]) ?? []);
  }, [session]);

  useEffect(() => {
    void loadConversations();
    const channel = supabase
      .channel('conversations-changes')
      .on('postgres_changes', { event: '*', table: 'conversations' }, () => void loadConversations())
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadConversations]);

  const activeConv = conversations?.find((c) => c.id === activeId) ?? null;
  const otherUser: Profile | undefined = activeConv
    ? activeConv.client_id === profile?.id
      ? activeConv.owner
      : activeConv.client
    : undefined;

  useEffect(() => {
    if (!activeId) {
      setMessages([]);
      return;
    }
    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', activeId!)
        .order('created_at', { ascending: true });
      setMessages((data as Message[]) ?? []);
      // Mark received messages as read
      await supabase
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('conversation_id', activeId!)
        .neq('sender_id', session!.user.id)
        .is('read_at', null);
    }
    void loadMessages();

    const channel = supabase
      .channel(`messages-${activeId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', table: 'messages', filter: `conversation_id=eq.${activeId}` },
        (payload) => {
          const msg = payload.new as Message;
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeId, session]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim() || !profile || !activeId) return;
    setSending(true);
    const body = newMessage.trim();
    setNewMessage('');
    const { error } = await supabase
      .from('messages')
      .insert({ conversation_id: activeId, sender_id: profile.id, body });
    setSending(false);
    if (error) setNewMessage(body);
  }

  if (conversations === null) {
    return <Loader2 className="mx-auto mt-24 h-8 w-8 animate-spin text-navy-400" />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-navy-900">Messagerie</h1>

      <div className="mt-6 grid overflow-hidden rounded-2xl border border-gray-200 bg-white lg:grid-cols-[320px_1fr]">
        {/* Conversation list */}
        <div className={`${activeId ? 'hidden lg:block' : ''} border-r border-gray-200`}>
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-sm text-gray-500">
              <MessageSquare className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-2">Aucune conversation. Contactez un propriétaire depuis une annonce.</p>
            </div>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-gray-100 overflow-y-auto lg:max-h-[70vh]">
              {conversations.map((c) => {
                const other = c.client_id === profile?.id ? c.owner : c.client;
                return (
                  <li key={c.id}>
                    <button
                      onClick={() => setParams({ conv: c.id })}
                      className={`flex w-full items-center gap-3 p-4 text-left transition hover:bg-navy-50 ${
                        c.id === activeId ? 'bg-navy-50' : ''
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-100 font-semibold text-navy-700">
                        {(other?.full_name || '?').charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-navy-900">
                          {other?.full_name || 'Utilisateur'}
                        </span>
                        <span className="block truncate text-xs text-gray-500">
                          {c.property?.title ?? 'Sans bien associé'}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Chat area */}
        <div className={`${activeId ? '' : 'hidden lg:flex'} flex h-[70vh] flex-col`}>
          {activeConv ? (
            <>
              <div className="flex items-center gap-3 border-b border-gray-200 p-4">
                <button
                  onClick={() => setParams({})}
                  className="rounded-lg p-1.5 hover:bg-gray-100 lg:hidden"
                  aria-label="Retour"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-900">
                    {otherUser?.full_name || 'Utilisateur'}
                  </p>
                  {activeConv.property && (
                    <p className="truncate text-xs text-gray-500">
                      {activeConv.property.title} —{' '}
                      {formatPrice(activeConv.property.price, activeConv.property.listing_type)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4">
                {messages.length === 0 && (
                  <p className="mt-10 text-center text-sm text-gray-400">
                    Envoyez le premier message pour démarrer la conversation.
                  </p>
                )}
                {messages.map((m) => {
                  const mine = m.sender_id === profile?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'rounded-br-md bg-navy-800 text-white'
                            : 'rounded-bl-md bg-white text-navy-900 shadow-sm'
                        }`}
                      >
                        <p className="whitespace-pre-line">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${mine ? 'text-navy-200' : 'text-gray-400'}`}>
                          {new Date(m.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {mine && (m.read_at ? ' · Lu' : ' · Envoyé')}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              <form onSubmit={sendMessage} className="flex gap-2 border-t border-gray-200 p-3">
                <input
                  className="input flex-1"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Écrivez votre message…"
                />
                <button type="submit" disabled={sending || !newMessage.trim()} className="btn-primary px-4">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center p-10 text-center text-gray-400">
              Sélectionnez une conversation
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
