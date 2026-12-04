import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  Eye,
  Users,
  CalendarDays,
  Loader2,
  Pencil,
  Trash2,
  PauseCircle,
  PlayCircle,
  BadgeCheck,
  UploadCloud,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { uploadFile } from '@/lib/storage';
import {
  formatPrice,
  formatDate,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  type Property,
  type Profile,
} from '@/lib/types';

type Tab = 'listings' | 'visits' | 'verification';

export function OwnerDashboardPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('listings');
  const [listings, setListings] = useState<Property[] | null>(null);
  const [visits, setVisits] = useState<(VisitRequest & { property?: Property; client?: Profile })[] | null>(null);
  const [stats, setStats] = useState({ totalViews: 0, interested: 0, pendingVisits: 0 });

  useEffect(() => {
    async function load() {
      const { data: props } = await supabase
        .from('properties')
        .select('*')
        .eq('owner_id', profile!.id)
        .order('created_at', { ascending: false });
      const items = (props as Property[]) ?? [];
      setListings(items);

      const totalViews = items.reduce((sum, p) => sum + (p.views_count ?? 0), 0);

      const { data: favs } = await supabase
        .from('favorites')
        .select('property_id')
        .in('property_id', items.map((p) => p.id));
      const { count: convCount } = await supabase
        .from('conversations')
        .select('id', { count: 'exact', head: true })
        .eq('owner_id', profile!.id);

      const { data: v } = await supabase
        .from('visit_requests')
        .select('*, property:properties(*), client:profiles!visit_requests_client_id_fkey(*)')
        .eq('owner_id', profile!.id)
        .order('created_at', { ascending: false });
      setVisits((v as typeof visits) ?? []);

      setStats({
        totalViews,
        interested: (favs?.length ?? 0) + (convCount ?? 0),
        pendingVisits: ((v as (VisitRequest & { client?: Profile })[]) ?? []).filter((x) => x.status === 'pending').length,
      });
    }
    if (profile) void load();
  }, [profile]);

  async function setStatus(id: string, status: Property['status']) {
    await supabase.from('properties').update({ status }).eq('id', id);
    setListings((prev) => (prev ?? []).map((p) => (p.id === id ? { ...p, status } : p)));
  }

  async function remove(id: string) {
    if (!window.confirm('Supprimer définitivement cette annonce ?')) return;
    await supabase.from('properties').delete().eq('id', id);
    setListings((prev) => (prev ?? []).filter((p) => p.id !== id));
  }

  async function setVisitStatus(id: string, status: VisitRequest['status']) {
    await supabase.from('visit_requests').update({ status }).eq('id', id);
    setVisits((prev) => (prev ?? []).map((v) => (v.id === id ? { ...v, status } : v)));
  }

  if (listings === null || visits === null) {
    return <Loader2 className="mx-auto mt-24 h-8 w-8 animate-spin text-navy-400" />;
  }

  const statusBadge: Record<Property['status'], string> = {
    pending: 'bg-amber-100 text-amber-800',
    published: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-700',
    sold: 'bg-navy-100 text-navy-800',
    rented: 'bg-navy-100 text-navy-800',
    suspended: 'bg-gray-200 text-gray-600',
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            Tableau de bord
          </h1>
          <p className="mt-1 text-sm text-gray-500">Gérez vos annonces et vos clients.</p>
        </div>
        <Link to="/publier" className="btn-gold">
          <PlusCircle className="h-4 w-4" /> Nouvelle annonce
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: <Eye className="h-5 w-5" />, label: 'Vues totales', value: stats.totalViews },
          { icon: <Users className="h-5 w-5" />, label: 'Intéressés', value: stats.interested },
          { icon: <CalendarDays className="h-5 w-5" />, label: 'Visites à traiter', value: stats.pendingVisits },
          { icon: <PlusCircle className="h-5 w-5" />, label: 'Annonces', value: listings.length },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-3 p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-700">
              {s.icon}
            </span>
            <div>
              <p className="text-xs text-gray-500">{s.label}</p>
              <p className="font-display text-lg font-bold text-navy-900">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto border-b border-gray-200 pb-px">
        {(
          [
            { id: 'listings', label: 'Mes annonces', icon: <PlusCircle className="h-4 w-4" /> },
            { id: 'visits', label: `Demandes de visite${stats.pendingVisits > 0 ? ` (${stats.pendingVisits})` : ''}`, icon: <CalendarDays className="h-4 w-4" /> },
            { id: 'verification', label: 'Vérification', icon: <ShieldCheck className="h-4 w-4" /> },
          ] as { id: Tab; label: string; icon: React.ReactNode }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-medium transition ${
              tab === t.id ? 'border-b-2 border-gold-500 text-navy-900' : 'text-gray-500 hover:text-navy-800'
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'listings' && (
          listings.length === 0 ? (
            <div className="card p-10 text-center">
              <p className="text-gray-500">Vous n'avez pas encore publié d'annonce.</p>
              <Link to="/publier" className="btn-primary mt-4">Publier ma première annonce</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {listings.map((p) => (
                <div key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
                  {p.images?.[0] ? (
                    <img src={p.images[0]} alt="" className="h-20 w-28 rounded-xl object-cover" />
                  ) : (
                    <div className="flex h-20 w-28 items-center justify-center rounded-xl bg-gray-100">
                      <UploadCloud className="h-6 w-6 text-gray-300" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <Link to={`/biens/${p.id}`} className="block truncate font-semibold text-navy-900 hover:text-navy-700">
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {PROPERTY_TYPE_LABELS[p.property_type]} · {p.city_name ?? ''} ·{' '}
                      {formatPrice(p.price, p.listing_type)}
                    </p>
                    <p className="mt-1 flex items-center gap-3 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {p.views_count} vues</span>
                      {p.is_verified && (
                        <span className="flex items-center gap-1 text-gold-600">
                          <BadgeCheck className="h-3.5 w-3.5" /> Vérifiée
                        </span>
                      )}
                    </p>
                  </div>
                  <span className={`badge ${statusBadge[p.status]}`}>{PROPERTY_STATUS_LABELS[p.status]}</span>
                  <div className="flex gap-1.5">
                    {p.status === 'published' ? (
                      <button
                        onClick={() => setStatus(p.id, 'suspended')}
                        title="Mettre en pause"
                        className="rounded-lg p-2 text-navy-600 hover:bg-navy-50"
                      >
                        <PauseCircle className="h-4.5 w-4.5" />
                      </button>
                    ) : p.status === 'suspended' ? (
                      <button
                        onClick={() => setStatus(p.id, 'pending')}
                        title="Republier (nouvelle validation)"
                        className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50"
                      >
                        <PlayCircle className="h-4.5 w-4.5" />
                      </button>
                    ) : p.status === 'sold' || p.status === 'rented' ? null : null}
                    {p.status === 'published' && (
                      <button
                        onClick={() => setStatus(p.id, p.listing_type === 'sale' ? 'sold' : 'rented')}
                        title="Marquer comme vendue/louée"
                        className="rounded-lg p-2 text-navy-600 hover:bg-navy-50"
                      >
                        <BadgeCheck className="h-4.5 w-4.5" />
                      </button>
                    )}
                    <Link
                      to={`/modifier/${p.id}`}
                      className="rounded-lg p-2 text-navy-600 hover:bg-navy-50"
                      title="Modifier"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      onClick={() => remove(p.id)}
                      className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'visits' && (
          visits.length === 0 ? (
            <div className="card p-10 text-center text-gray-500">
              Aucune demande de visite pour le moment.
            </div>
          ) : (
            <div className="space-y-3">
              {visits.map((v) => (
                <div key={v.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-navy-900">
                      {v.client?.full_name || 'Client'}
                    </p>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {v.property?.title ?? ''} — visite souhaitée le {formatDate(v.preferred_date)}
                    </p>
                    {v.message && <p className="mt-1 text-sm italic text-gray-600">« {v.message} »</p>}
                  </div>
                  <span
                    className={`badge ${
                      v.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : v.status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {v.status === 'pending' ? 'En attente' : v.status === 'accepted' ? 'Acceptée' : v.status === 'refused' ? 'Refusée' : 'Annulée'}
                  </span>
                  {v.status === 'pending' && (
                    <div className="flex gap-2">
                      <button onClick={() => setVisitStatus(v.id, 'accepted')} className="btn-primary px-4 py-2 text-xs">
                        Accepter
                      </button>
                      <button onClick={() => setVisitStatus(v.id, 'refused')} className="btn-outline px-4 py-2 text-xs">
                        Refuser
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'verification' && <VerificationSection />}
      </div>
    </div>
  );
}

function VerificationSection() {
  const { profile, refreshProfile } = useAuth();
  const [docs, setDocs] = useState<{ id: string; doc_type: string; file_url: string; status: string }[] | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    supabase
      .from('verification_documents')
      .select('id, doc_type, file_url, status')
      .eq('user_id', profile!.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setDocs(data ?? []));
  }, [profile]);

  async function submitDoc(e: React.ChangeEvent<HTMLInputElement>, docType: string) {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadFile(file, profile.id);
      await supabase
        .from('verification_documents')
        .insert({ user_id: profile.id, doc_type: docType, file_url: publicUrl });
      if (profile.verification_status === 'none' || profile.verification_status === 'rejected') {
        await supabase.from('profiles').update({ verification_status: 'pending' }).eq('id', profile.id);
        await refreshProfile();
      }
      const { data } = await supabase
        .from('verification_documents')
        .select('id, doc_type, file_url, status')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });
      setDocs(data ?? []);
    } finally {
      setUploading(false);
    }
  }

  const docTypes = [
    { key: 'identity', label: "Pièce d'identité (CNI, passeport…)" },
    { key: 'property_title', label: 'Justificatif de propriété (titre, acte…)' },
  ];

  return (
    <div className="card max-w-2xl space-y-5 p-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-8 w-8 text-gold-500" />
        <div>
          <h2 className="font-display text-lg font-bold text-navy-900">Devenir propriétaire vérifié</h2>
          <p className="text-sm text-gray-500">
            Soumettez vos documents. Un administrateur les examinera avant d'attribuer
            le badge « Propriétaire vérifié ».
          </p>
        </div>
      </div>

      {profile?.verification_status === 'verified' && (
        <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
          Votre compte est vérifié. Merci pour votre confiance.
        </p>
      )}
      {profile?.verification_status === 'pending' && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-700">
          Vos documents sont en cours d'examen par notre équipe.
        </p>
      )}

      <div className="space-y-4">
        {docTypes.map((dt) => {
          const existing = docs?.find((d) => d.doc_type === dt.key);
          return (
            <div key={dt.key} className="rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-navy-900">{dt.label}</p>
                {existing && (
                  <span
                    className={`badge ${
                      existing.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : existing.status === 'rejected'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {existing.status === 'approved' ? 'Validé' : existing.status === 'rejected' ? 'Refusé' : 'En examen'}
                  </span>
                )}
              </div>
              <label className="btn-outline mt-3 cursor-pointer text-xs">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                {existing ? 'Remplacer le document' : 'Téléverser le document'}
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => submitDoc(e, dt.key)}
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}

