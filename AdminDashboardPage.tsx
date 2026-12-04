import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Building2,
  Eye,
  Flag,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  XCircle,
  Trash2,
  CircleOff,
  Plus,
  Home,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  PROPERTY_TYPE_LABELS,
  formatPrice,
  formatDate,
  type Property,
  type Profile,
  type PropertyReport,
  type VerificationDocument,
  type City,
  type Neighborhood,
} from '@/lib/types';

type Tab = 'pending' | 'reports' | 'verification' | 'users' | 'locations';

export function AdminDashboardPage() {
  const { profile } = useAuth();
  const [tab, setTab] = useState<Tab>('pending');
  const [pending, setPending] = useState<(Property & { owner?: Profile })[] | null>(null);
  const [reports, setReports] = useState<(PropertyReport & { property?: Property })[] | null>(null);
  const [verifs, setVerifs] = useState<(VerificationDocument & { user?: Profile })[] | null>(null);
  const [users, setUsers] = useState<Profile[] | null>(null);
  const [stats, setStats] = useState({ users: 0, owners: 0, listings: 0, views: 0 });

  async function loadAll() {
    const { data: pend } = await supabase
      .from('properties')
      .select('*, owner:profiles!properties_owner_id_fkey(*)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    setPending((pend as typeof pending) ?? []);

    const { data: rep } = await supabase
      .from('property_reports')
      .select('*, property:properties(*)')
      .eq('status', 'open')
      .order('created_at', { ascending: false });
    setReports((rep as typeof reports) ?? []);

    const { data: ver } = await supabase
      .from('verification_documents')
      .select('*, user:profiles!verification_documents_user_id_fkey(*)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    setVerifs((ver as typeof verifs) ?? []);

    const { data: usrs } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    setUsers((usrs as Profile[]) ?? []);

    const { count: listingCount } = await supabase
      .from('properties')
      .select('id', { count: 'exact', head: true });
    const { data: viewsData } = await supabase
      .from('properties')
      .select('views_count');
    setStats({
      users: (usrs ?? []).length,
      owners: (usrs ?? []).filter((u) => u.role === 'owner' || u.role === 'agency').length,
      listings: listingCount ?? 0,
      views: (viewsData ?? []).reduce((s, p) => s + (p.views_count ?? 0), 0),
    });
  }

  useEffect(() => {
    void loadAll();
  }, []);

  async function moderate(id: string, status: Property['status'], verified = false) {
    await supabase
      .from('properties')
      .update({ status, is_verified: verified })
      .eq('id', id);
    setPending((prev) => (prev ?? []).filter((p) => p.id !== id));
  }

  async function resolveReport(id: string, status: PropertyReport['status']) {
    await supabase.from('property_reports').update({ status }).eq('id', id);
    setReports((prev) => (prev ?? []).filter((r) => r.id !== id));
  }

  async function reviewVerification(doc: VerificationDocument & { user?: Profile }, approve: boolean) {
    await supabase
      .from('verification_documents')
      .update({ status: approve ? 'approved' : 'rejected', reviewed_by: profile!.id })
      .eq('id', doc.id);
    if (approve && doc.user) {
      await supabase
        .from('profiles')
        .update({ verification_status: 'verified' })
        .eq('id', doc.user.id);
      await supabase
        .from('properties')
        .update({ is_verified: true })
        .eq('owner_id', doc.user.id);
    }
    setVerifs((prev) => (prev ?? []).filter((v) => v.id !== doc.id));
  }

  async function toggleSuspend(u: Profile) {
    const next = u.account_status === 'active' ? 'suspended' : 'active';
    await supabase.from('profiles').update({ account_status: next }).eq('id', u.id);
    setUsers((prev) => (prev ?? []).map((p) => (p.id === u.id ? { ...p, account_status: next } : p)));
  }

  if (pending === null || reports === null || verifs === null || users === null) {
    return <Loader2 className="mx-auto mt-24 h-8 w-8 animate-spin text-navy-400" />;
  }

  const tabDefs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'pending', label: 'Annonces en attente', badge: pending.length },
    { id: 'reports', label: 'Signalements', badge: reports.length },
    { id: 'verification', label: 'Vérifications', badge: verifs.length },
    { id: 'users', label: 'Utilisateurs' },
    { id: 'locations', label: 'Villes & quartiers' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">Administration</h1>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { icon: <Users className="h-5 w-5" />, label: 'Utilisateurs', value: stats.users },
          { icon: <ShieldCheck className="h-5 w-5" />, label: 'Propriétaires & agences', value: stats.owners },
          { icon: <Building2 className="h-5 w-5" />, label: 'Annonces', value: stats.listings },
          { icon: <Eye className="h-5 w-5" />, label: 'Vues cumulées', value: stats.views },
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
        {tabDefs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex shrink-0 items-center gap-2 rounded-t-xl px-4 py-3 text-sm font-medium transition ${
              tab === t.id ? 'border-b-2 border-gold-500 text-navy-900' : 'text-gray-500 hover:text-navy-800'
            }`}
          >
            {t.label}
            {t.badge != null && t.badge > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === 'pending' && (
          pending.length === 0 ? (
            <Empty text="Aucune annonce en attente de validation." />
          ) : (
            <div className="space-y-3">
              {pending.map((p) => (
                <div key={p.id} className="card flex flex-wrap items-center gap-4 p-4">
                  {p.images?.[0] && (
                    <img src={p.images[0]} alt="" className="h-20 w-28 rounded-xl object-cover" />
                  )}
                  <div className="min-w-0 flex-1">
                    <Link to={`/biens/${p.id}`} className="block truncate font-semibold text-navy-900 hover:text-navy-700">
                      {p.title}
                    </Link>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {PROPERTY_TYPE_LABELS[p.property_type]} · {p.city_name ?? ''} · {formatPrice(p.price, p.listing_type)}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400">
                      Par {p.owner?.full_name || 'Inconnu'} · {formatDate(p.created_at)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => moderate(p.id, 'published', true)} className="btn-primary px-3 py-2 text-xs">
                      <CheckCircle2 className="h-4 w-4" /> Approuver + vérifier
                    </button>
                    <button onClick={() => moderate(p.id, 'published')} className="btn-outline px-3 py-2 text-xs">
                      Approuver
                    </button>
                    <button onClick={() => moderate(p.id, 'rejected')} className="btn-outline border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50">
                      <XCircle className="h-4 w-4" /> Refuser
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'reports' && (
          reports.length === 0 ? (
            <Empty text="Aucun signalement ouvert." />
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div key={r.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <Flag className="h-5 w-5 shrink-0 text-red-500" />
                  <div className="min-w-0 flex-1">
                    <Link to={`/biens/${r.property_id}`} className="block truncate font-semibold text-navy-900 hover:text-navy-700">
                      {r.property?.title ?? 'Bien supprimé'}
                    </Link>
                    <p className="mt-0.5 text-sm text-gray-600">« {r.reason} »</p>
                    <p className="mt-0.5 text-xs text-gray-400">{formatDate(r.created_at)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        void supabase.from('properties').delete().eq('id', r.property_id);
                        resolveReport(r.id, 'resolved');
                      }}
                      className="btn-outline border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" /> Supprimer l'annonce
                    </button>
                    <button onClick={() => resolveReport(r.id, 'dismissed')} className="btn-outline px-3 py-2 text-xs">
                      Ignorer
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'verification' && (
          verifs.length === 0 ? (
            <Empty text="Aucune demande de vérification en attente." />
          ) : (
            <div className="space-y-3">
              {verifs.map((v) => (
                <div key={v.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <ShieldCheck className="h-5 w-5 shrink-0 text-gold-500" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-navy-900">{v.user?.full_name || 'Utilisateur'}</p>
                    <p className="text-sm text-gray-500">
                      {v.doc_type === 'identity' ? "Pièce d'identité" : 'Justificatif de propriété'} · {formatDate(v.created_at)}
                    </p>
                  </div>
                  <a href={v.file_url} target="_blank" rel="noreferrer" className="text-sm font-medium text-navy-700 underline">
                    Voir le document
                  </a>
                  <div className="flex gap-2">
                    <button onClick={() => reviewVerification(v, true)} className="btn-primary px-3 py-2 text-xs">
                      <CheckCircle2 className="h-4 w-4" /> Valider
                    </button>
                    <button onClick={() => reviewVerification(v, false)} className="btn-outline border-red-200 px-3 py-2 text-xs text-red-600">
                      <XCircle className="h-4 w-4" /> Refuser
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'users' && (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 text-xs uppercase text-gray-400">
                <tr>
                  <th className="p-4">Nom</th>
                  <th className="p-4">Rôle</th>
                  <th className="p-4">Vérification</th>
                  <th className="p-4">Statut</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-4 font-medium text-navy-900">{u.full_name || '—'}</td>
                    <td className="p-4 text-gray-600">{u.role}</td>
                    <td className="p-4">
                      {u.verification_status === 'verified' ? (
                        <span className="badge bg-emerald-100 text-emerald-800">Vérifié</span>
                      ) : (
                        <span className="text-gray-400">{u.verification_status}</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className={`badge ${u.account_status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                        {u.account_status === 'active' ? 'Actif' : 'Suspendu'}
                      </span>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => toggleSuspend(u)}
                        className="rounded-lg p-2 text-navy-600 hover:bg-navy-50"
                        title={u.account_status === 'active' ? 'Suspendre le compte' : 'Réactiver le compte'}
                      >
                        <CircleOff className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'locations' && <LocationsSection />}
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="card p-10 text-center text-gray-500">
      <Home className="mx-auto h-8 w-8 text-gray-300" />
      <p className="mt-2">{text}</p>
    </div>
  );
}

function LocationsSection() {
  const [cities, setCities] = useState<City[] | null>(null);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[] | null>(null);
  const [newCity, setNewCity] = useState('');
  const [newHood, setNewHood] = useState('');
  const [hoodCity, setHoodCity] = useState('');

  async function load() {
    const [c, n] = await Promise.all([
      supabase.from('cities').select('*').order('name'),
      supabase.from('neighborhoods').select('*, city:cities(name)').order('name'),
    ]);
    setCities((c.data as City[]) ?? []);
    setNeighborhoods((n.data as unknown as Neighborhood[]) ?? []);
  }

  useEffect(() => {
    void load();
  }, []);

  async function addCity(e: React.FormEvent) {
    e.preventDefault();
    if (!newCity.trim()) return;
    await supabase.from('cities').insert({ name: newCity.trim() });
    setNewCity('');
    void load();
  }

  async function addNeighborhood(e: React.FormEvent) {
    e.preventDefault();
    if (!newHood.trim() || !hoodCity) return;
    await supabase.from('neighborhoods').insert({ city_id: hoodCity, name: newHood.trim() });
    setNewHood('');
    void load();
  }

  if (cities === null || neighborhoods === null) {
    return <Loader2 className="mx-auto h-8 w-8 animate-spin text-navy-400" />;
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card p-6">
        <h3 className="font-display font-bold text-navy-900">Villes</h3>
        <form onSubmit={addCity} className="mt-4 flex gap-2">
          <input className="input flex-1" value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="Nouvelle ville" />
          <button type="submit" className="btn-primary px-4"><Plus className="h-4 w-4" /></button>
        </form>
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {cities.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2.5">
              <span className="text-navy-900">{c.name}</span>
              <span className="text-xs text-gray-400">{c.country}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-6">
        <h3 className="font-display font-bold text-navy-900">Quartiers</h3>
        <form onSubmit={addNeighborhood} className="mt-4 space-y-2">
          <select className="input" value={hoodCity} onChange={(e) => setHoodCity(e.target.value)}>
            <option value="">Choisir la ville</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input className="input flex-1" value={newHood} onChange={(e) => setNewHood(e.target.value)} placeholder="Nouveau quartier" />
            <button type="submit" className="btn-primary px-4"><Plus className="h-4 w-4" /></button>
          </div>
        </form>
        <ul className="mt-4 max-h-72 divide-y divide-gray-100 overflow-y-auto text-sm">
          {neighborhoods.map((n) => (
            <li key={n.id} className="flex items-center justify-between py-2.5">
              <span className="text-navy-900">{n.name}</span>
              <span className="text-xs text-gray-400">{(n as unknown as { city?: { name: string } }).city?.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
