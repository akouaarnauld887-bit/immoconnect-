import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Home,
  KeyRound,
  LandPlot,
  Building2,
  ShieldCheck,
  MessageSquare,
  MapPinned,
  Heart,
  UploadCloud,
  ArrowRight,
  Loader2,
  BadgeCheck,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PropertyCard } from '@/components/PropertyCard';
import type { City, Neighborhood, Property, PropertyType } from '@/lib/types';
import { PROPERTY_TYPE_LABELS } from '@/lib/types';

const HERO_IMAGE =
  'https://images.pexels.com/photos/13402800/pexels-photo-13402800.jpeg?auto=compress&cs=tinysrgb&h=650&w=940';

const PROPERTY_TYPES: PropertyType[] = ['land', 'house', 'apartment', 'villa', 'studio', 'building'];

export function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Section
        title="Biens récemment publiés"
        icon={<Home className="h-5 w-5" />}
        query={(q) => q.order('created_at', { ascending: false }).limit(6)}
      />
      <Section
        title="Terrains disponibles"
        icon={<LandPlot className="h-5 w-5" />}
        query={(q) =>
          q.eq('property_type', 'land').order('created_at', { ascending: false }).limit(3)
        }
      />
      <Section
        title="Maisons à vendre"
        icon={<KeyRound className="h-5 w-5" />}
        query={(q) =>
          q
            .eq('listing_type', 'sale')
            .in('property_type', ['house', 'villa'])
            .order('views_count', { ascending: false })
            .limit(3)
        }
      />
      <Section
        title="Maisons et appartements à louer"
        icon={<Building2 className="h-5 w-5" />}
        query={(q) =>
          q
            .eq('listing_type', 'rent')
            .in('property_type', ['house', 'villa', 'apartment', 'studio'])
            .order('created_at', { ascending: false })
            .limit(3)
        }
      />
      <OwnerCta />
    </>
  );
}

function Hero() {
  const navigate = useNavigate();
  const [cities, setCities] = useState<City[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [searching, setSearching] = useState(false);

  const [form, setForm] = useState({
    listing: 'sale',
    type: '',
    city: '',
    neighborhood: '',
    minPrice: '',
    maxPrice: '',
    bedrooms: '',
  });

  useEffect(() => {
    supabase.from('cities').select('*').order('name').then(({ data }) => setCities(data ?? []));
  }, []);

  useEffect(() => {
    if (!form.city) {
      setNeighborhoods([]);
      return;
    }
    supabase
      .from('neighborhoods')
      .select('*')
      .eq('city_id', form.city)
      .order('name')
      .then(({ data }) => setNeighborhoods(data ?? []));
  }, [form.city]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    const params = new URLSearchParams();
    params.set('listing', form.listing);
    if (form.type) params.set('type', form.type);
    if (form.city) {
      const city = cities.find((c) => c.id === form.city);
      if (city) params.set('city', city.name);
    }
    if (form.neighborhood) {
      const hood = neighborhoods.find((n) => n.id === form.neighborhood);
      if (hood) params.set('quartier', hood.name);
    }
    if (form.minPrice) params.set('prixMin', form.minPrice);
    if (form.maxPrice) params.set('prixMax', form.maxPrice);
    if (form.bedrooms) params.set('chambres', form.bedrooms);
    navigate(`/recherche?${params.toString()}`);
  }

  return (
    <section className="relative">
      <div className="absolute inset-0">
        <img src={HERO_IMAGE} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-navy-950/80 via-navy-950/60 to-navy-950/90" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-20 sm:px-6 sm:pb-20 sm:pt-28">
        <div className="max-w-2xl">
          <span className="badge bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40">
            <MapPinned className="h-3.5 w-3.5" /> Pointe-Noire · Brazzaville · Dolisie · Nkayi
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-tight text-white sm:text-5xl md:text-6xl">
            Trouvez votre prochain <span className="text-gold-400">chez-vous.</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-gray-200 sm:text-lg">
            Terrains, maisons et appartements vérifiés, directement mis en relation
            entre propriétaires, agences et acquéreurs au Congo-Brazzaville.
          </p>
        </div>

        <form
          onSubmit={handleSearch}
          className="mt-10 rounded-2xl bg-white/95 p-4 shadow-2xl backdrop-blur sm:p-5"
        >
          <div className="grid grid-cols-2 gap-3 md:grid-cols-7">
            <div className="col-span-2 md:col-span-1">
              <label className="label">Transaction</label>
              <select
                className="input"
                value={form.listing}
                onChange={(e) => setForm({ ...form, listing: e.target.value })}
              >
                <option value="sale">Acheter</option>
                <option value="rent">Louer</option>
              </select>
            </div>
            <div className="col-span-2 md:col-span-1">
              <label className="label">Type de bien</label>
              <select
                className="input"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="">Tous</option>
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {PROPERTY_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Ville</label>
              <select
                className="input"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value, neighborhood: '' })}
              >
                <option value="">Toutes</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quartier</label>
              <select
                className="input"
                value={form.neighborhood}
                onChange={(e) => setForm({ ...form, neighborhood: e.target.value })}
                disabled={!form.city}
              >
                <option value="">Tous</option>
                {neighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Budget min</label>
              <input
                type="number"
                className="input"
                placeholder="0"
                value={form.minPrice}
                onChange={(e) => setForm({ ...form, minPrice: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Budget max</label>
              <input
                type="number"
                className="input"
                placeholder="∞"
                value={form.maxPrice}
                onChange={(e) => setForm({ ...form, maxPrice: e.target.value })}
              />
            </div>
            <div className="col-span-2 flex items-end md:col-span-1">
              <button type="submit" disabled={searching} className="btn-gold w-full">
                {searching ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <Search className="h-4 w-4" /> Rechercher
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}

function Section({
  title,
  icon,
  query,
}: {
  title: string;
  icon: React.ReactNode;
  query: (q: ReturnType<typeof baseQuery>) => PromiseLike<any>;
}) {
  const [items, setItems] = useState<Property[] | null>(null);

  const load = useCallback(async () => {
    const q = baseQuery();
    const { data } = await query(q);
    setItems((data as Property[]) ?? []);
  }, [query]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-navy-900">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-100 text-navy-700">
            {icon}
          </span>
          {title}
        </h2>
        <Link
          to="/recherche"
          className="hidden items-center gap-1 text-sm font-semibold text-navy-700 hover:text-gold-600 sm:flex"
        >
          Tout voir <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {items === null ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-navy-400" />
        </div>
      ) : items.length === 0 ? (
        <div className="card p-10 text-center text-gray-500">
          Aucune annonce pour le moment. Revenez bientôt !
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      )}
    </section>
  );
}

function baseQuery() {
  return supabase
    .from('properties')
    .select('*')
    .eq('status', 'published');
}

function HowItWorks() {
  const steps = [
    {
      icon: <Search className="h-6 w-6" />,
      title: '1. Recherchez',
      text: 'Filtrez par ville, quartier, budget et type de bien parmi toutes les annonces vérifiées.',
    },
    {
      icon: <MessageSquare className="h-6 w-6" />,
      title: '2. Contactez',
      text: 'Discutez directement avec le propriétaire via la messagerie intégrée ou WhatsApp.',
    },
    {
      icon: <BadgeCheck className="h-6 w-6" />,
      title: '3. Visitez en confiance',
      text: 'Demandez une visite et vérifiez le badge « Propriétaire vérifié » avant de vous engager.',
    },
  ];

  return (
    <section className="bg-navy-950 py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-center font-display text-3xl font-bold text-white">
          Comment ça marche ?
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-white/10 bg-white/5 p-6 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
                {s.icon}
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-300">{s.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function OwnerCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-12 sm:px-12">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gold-500/10" />
        <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-gold-500/5" />
        <div className="relative grid items-center gap-8 md:grid-cols-2">
          <div>
            <span className="badge bg-gold-500/15 text-gold-300 ring-1 ring-gold-500/40">
              <UploadCloud className="h-3.5 w-3.5" /> Propriétaires & agences
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold text-white">
              Publiez vos biens gratuitement.
            </h2>
            <p className="mt-3 max-w-md text-gray-300">
              Ajoutez vos terrains, maisons ou appartements en quelques minutes.
              Recevez directement les demandes des clients intéressés par messagerie,
              WhatsApp ou demandes de visite.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/publier" className="btn-gold">
                Publier une annonce
              </Link>
              <Link to="/inscription" className="btn-outline border-white/20 bg-transparent text-white hover:bg-white/10">
                Créer un compte propriétaire
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { icon: <Heart className="h-5 w-5" />, label: 'Favoris illimités' },
              { icon: <ShieldCheck className="h-5 w-5" />, label: 'Badge vérifié' },
              { icon: <MessageSquare className="h-5 w-5" />, label: 'Messagerie intégrée' },
            ].map((f) => (
              <div key={f.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gold-500/20 text-gold-300">
                  {f.icon}
                </div>
                <p className="mt-2 text-xs font-medium text-gray-200">{f.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
