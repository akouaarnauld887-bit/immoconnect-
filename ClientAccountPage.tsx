import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Heart,
  CalendarDays,
  Bell,
  Loader2,
  BadgeCheck,
  UploadCloud,
  Trash2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { PropertyCard } from '@/components/PropertyCard';
import { uploadFile } from '@/lib/storage';
import { formatDate, type Property, type VisitRequest, type AppNotification } from '@/lib/types';

type Tab = 'profile' | 'favorites' | 'visits' | 'notifications';

export function ClientAccountPage() {
  const { profile, refreshProfile } = useAuth();
  const [tab, setTab] = useState<Tab>('profile');

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile', label: 'Mon profil', icon: <User className="h-4 w-4" /> },
    { id: 'favorites', label: 'Favoris', icon: <Heart className="h-4 w-4" /> },
    { id: 'visits', label: 'Mes visites', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Bonjour {profile?.full_name?.split(' ')[0] || ''}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {profile?.verification_status === 'verified'
              ? 'Compte vérifié'
              : 'Bienvenue sur votre espace personnel'}
          </p>
        </div>
        <Link to="/recherche" className="btn-outline">Rechercher un bien</Link>
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-gray-200 pb-px">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-medium transition ${
              tab === t.id
                ? 'border-b-2 border-gold-500 text-navy-900'
                : 'text-gray-500 hover:text-navy-800'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'profile' && <ProfileSection />}
        {tab === 'favorites' && <FavoritesSection />}
        {tab === 'visits' && <VisitsSection />}
        {tab === 'notifications' && <NotificationsSection />}
      </div>

      <button onClick={() => void refreshProfile()} className="hidden" aria-hidden />
    </div>
  );
}

function ProfileSection() {
  const { profile, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp ?? '');
  const [about, setAbout] = useState(profile?.about ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  if (!profile) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    await supabase
      .from('profiles')
      .update({ full_name: fullName, phone: phone || null, whatsapp: whatsapp || null, about: about || null })
      .eq('id', profile!.id);
    await refreshProfile();
    setSaving(false);
    setSaved(true);
  }

  async function handleAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadFile(file, profile!.id);
      await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', profile!.id);
      await refreshProfile();
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="card max-w-2xl space-y-4 p-6">
      <div className="flex items-center gap-4">
        {profile.avatar_url ? (
          <img src={profile.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-100 font-display text-xl font-bold text-navy-700">
            {(profile.full_name || '?').charAt(0).toUpperCase()}
          </span>
        )}
        <label className="btn-outline cursor-pointer">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          Changer la photo
          <input type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
        </label>
        {profile.verification_status === 'verified' && (
          <span className="badge bg-emerald-100 text-emerald-800">
            <BadgeCheck className="h-3.5 w-3.5" /> Vérifié
          </span>
        )}
      </div>

      <div>
        <label className="label">Nom complet</label>
        <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label">Téléphone</label>
          <input className="input" value={phone ?? ''} onChange={(e) => setPhone(e.target.value)} placeholder="+242 06 000 00 00" />
        </div>
        <div>
          <label className="label">WhatsApp</label>
          <input className="input" value={whatsapp ?? ''} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+242 06 000 00 00" />
        </div>
      </div>
      <div>
        <label className="label">À propos de vous</label>
        <textarea className="input" rows={3} value={about ?? ''} onChange={(e) => setAbout(e.target.value)} />
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer'}
        </button>
        {saved && <span className="text-sm text-emerald-600">Profil mis à jour.</span>}
      </div>
    </form>
  );
}

function FavoritesSection() {
  const { session } = useAuth();
  const [favorites, setFavorites] = useState<Property[] | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('favorites')
        .select('property:properties!inner(*)')
        .eq('user_id', session!.user.id)
        .order('created_at', { ascending: false });
      setFavorites(
        ((data ?? []) as unknown as { property: Property }[])
          .map((f) => f.property)
          .filter((p) => p.status === 'published')
      );
    }
    if (session) void load();
  }, [session]);

  async function removeFavorite(propertyId: string) {
    await supabase
      .from('favorites')
      .delete()
      .eq('user_id', session!.user.id)
      .eq('property_id', propertyId);
    setFavorites((prev) => (prev ?? []).filter((p) => p.id !== propertyId));
  }

  if (favorites === null) {
    return <Loader2 className="mx-auto h-8 w-8 animate-spin text-navy-400" />;
  }

  if (favorites.length === 0) {
    return (
      <div className="card p-10 text-center">
        <Heart className="mx-auto h-10 w-10 text-gray-300" />
        <p className="mt-3 text-gray-500">Vous n'avez pas encore de favoris.</p>
        <Link to="/recherche" className="btn-primary mt-4">Découvrir les biens</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {favorites.map((p) => (
        <div key={p.id} className="relative">
          <PropertyCard property={p} favorited />
          <button
            onClick={() => removeFavorite(p.id)}
            className="absolute -right-2 -top-2 z-10 rounded-full bg-red-500 p-1.5 text-white shadow hover:bg-red-600"
            aria-label="Retirer des favoris"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function VisitsSection() {
  const { session } = useAuth();
  const [visits, setVisits] = useState<(VisitRequest & { property?: Property })[] | null>(null);

  useEffect(() => {
    supabase
      .from('visit_requests')
      .select('*, property:properties(*)')
      .eq('client_id', session!.user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setVisits((data as typeof visits) ?? []));
  }, [session]);

  async function cancel(id: string) {
    await supabase.from('visit_requests').update({ status: 'cancelled' }).eq('id', id);
    setVisits((prev) => (prev ?? []).map((v) => (v.id === id ? { ...v, status: 'cancelled' } : v)));
  }

  if (visits === null) return <Loader2 className="mx-auto h-8 w-8 animate-spin text-navy-400" />;

  const statusBadge: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    accepted: 'bg-emerald-100 text-emerald-800',
    refused: 'bg-red-100 text-red-700',
    cancelled: 'bg-gray-100 text-gray-600',
  };
  const statusLabel: Record<string, string> = {
    pending: 'En attente',
    accepted: 'Acceptée',
    refused: 'Refusée',
    cancelled: 'Annulée',
  };

  if (visits.length === 0) {
    return (
      <div className="card p-10 text-center text-gray-500">
        Aucune demande de visite pour le moment.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {visits.map((v) => (
        <div key={v.id} className="card flex flex-wrap items-center gap-4 p-4">
          <div className="min-w-0 flex-1">
            <Link to={`/biens/${v.property_id}`} className="font-semibold text-navy-900 hover:text-navy-700">
              {v.property?.title ?? 'Bien'}
            </Link>
            <p className="mt-0.5 text-sm text-gray-500">
              Visite souhaitée le {formatDate(v.preferred_date)}
              {v.message ? ` — « ${v.message} »` : ''}
            </p>
          </div>
          <span className={`badge ${statusBadge[v.status]}`}>{statusLabel[v.status]}</span>
          {v.status === 'pending' && (
            <button onClick={() => cancel(v.id)} className="text-sm font-medium text-red-600 hover:underline">
              Annuler
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

function NotificationsSection() {
  const { session } = useAuth();
  const [items, setItems] = useState<AppNotification[] | null>(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', session!.user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      setItems((data as AppNotification[]) ?? []);
      await supabase
        .from('notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('user_id', session!.user.id)
        .is('read_at', null);
    }
    if (session) void load();
  }, [session]);

  if (items === null) return <Loader2 className="mx-auto h-8 w-8 animate-spin text-navy-400" />;

  if (items.length === 0) {
    return <div className="card p-10 text-center text-gray-500">Aucune notification.</div>;
  }

  return (
    <div className="space-y-2">
      {items.map((n) => (
        <div
          key={n.id}
          className={`card p-4 ${n.read_at ? '' : 'border-l-4 border-gold-500'}`}
        >
          <p className="font-semibold text-navy-900">{n.title}</p>
          {n.body && <p className="mt-0.5 text-sm text-gray-600">{n.body}</p>}
          <p className="mt-1 text-xs text-gray-400">{formatDate(n.created_at)}</p>
        </div>
      ))}
    </div>
  );
}
