import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Map as MapIcon, List, X, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PropertyCard } from '@/components/PropertyCard';
import MapView from '@/components/MapView';
import { useAuth } from '@/context/AuthContext';
import {
  PROPERTY_TYPE_LABELS,
  formatPrice,
  type City,
  type Neighborhood,
  type Property,
  type PropertyType,
} from '@/lib/types';

const PROPERTY_TYPES = Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[];

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const { session } = useAuth();

  const [cities, setCities] = useState<City[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [properties, setProperties] = useState<Property[] | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');

  const [filters, setFilters] = useState({
    listing: params.get('listing') ?? 'sale',
    type: params.get('type') ?? '',
    city: params.get('city') ?? '',
    quartier: params.get('quartier') ?? '',
    minPrice: params.get('prixMin') ?? '',
    maxPrice: params.get('prixMax') ?? '',
    bedrooms: params.get('chambres') ?? '',
    minArea: params.get('surfaceMin') ?? '',
    verifiedOnly: params.get('verifie') === '1',
    availableOnly: true,
  });

  useEffect(() => {
    supabase.from('cities').select('*').order('name').then(({ data }) => setCities(data ?? []));
  }, []);

  useEffect(() => {
    if (!filters.city) {
      setNeighborhoods([]);
      return;
    }
    supabase
      .from('neighborhoods')
      .select('*')
      .eq('city_id', filters.city)
      .order('name')
      .then(({ data }) => setNeighborhoods(data ?? []));
  }, [filters.city]);

  useEffect(() => {
    if (!session) {
      setFavorites(new Set());
      return;
    }
    supabase
      .from('favorites')
      .select('property_id')
      .eq('user_id', session.user.id)
      .then(({ data }) =>
        setFavorites(new Set((data ?? []).map((f) => f.property_id as string)))
      );
  }, [session]);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      let q = supabase
        .from('properties')
        .select('*')
        .eq('status', 'published')
        .order('is_premium', { ascending: false })
        .order('created_at', { ascending: false });

      if (filters.listing) q = q.eq('listing_type', filters.listing);
      if (filters.type) q = q.eq('property_type', filters.type);
      if (filters.city) {
        const city = cities.find((c) => c.id === filters.city);
        if (city) q = q.eq('city_name', city.name);
      }
      if (filters.quartier) q = q.eq('neighborhood_name', filters.quartier);
      if (filters.minPrice) q = q.gte('price', Number(filters.minPrice));
      if (filters.maxPrice) q = q.lte('price', Number(filters.maxPrice));
      if (filters.bedrooms) q = q.gte('bedrooms', Number(filters.bedrooms));
      if (filters.minArea) q = q.gte('area_m2', Number(filters.minArea));
      if (filters.verifiedOnly) q = q.eq('is_verified', true);
      if (filters.availableOnly) q = q.eq('available', true);

      const { data } = await q;
      setProperties((data as Property[]) ?? []);
    }
    void load();
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, cities]);

  function setFilter(key: string, value: string | boolean) {
    setFilters((f) => ({ ...f, [key]: value }));
  }

  function toggleFavorite(id: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const mapPoints = useMemo(
    () =>
      (properties ?? [])
        .filter((p) => p.latitude != null && p.longitude != null)
        .map((p) => ({
          id: p.id,
          title: p.title,
          priceLabel: formatPrice(p.price, p.listing_type),
          latitude: p.latitude,
          longitude: p.longitude,
          image: p.images?.[0],
        })),
    [properties]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            {filters.listing === 'rent' ? 'Biens à louer' : 'Biens à acheter'}
            {filters.type && (
              <span className="text-navy-500"> — {PROPERTY_TYPE_LABELS[filters.type as PropertyType]}</span>
            )}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {properties === null ? 'Recherche…' : `${properties.length} résultat(s)`}
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowFilters(true)} className="btn-outline lg:hidden">
            <SlidersHorizontal className="h-4 w-4" /> Filtres
          </button>
          <div className="flex rounded-xl border border-gray-200 bg-white p-1">
            <button
              onClick={() => setView('list')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === 'list' ? 'bg-navy-800 text-white' : 'text-navy-700'}`}
            >
              <List className="mr-1 inline h-4 w-4" /> Liste
            </button>
            <button
              onClick={() => setView('map')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${view === 'map' ? 'bg-navy-800 text-white' : 'text-navy-700'}`}
            >
              <MapIcon className="mr-1 inline h-4 w-4" /> Carte
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <FiltersPanel
          filters={filters}
          setFilter={setFilter}
          cities={cities}
          neighborhoods={neighborhoods}
          className="hidden lg:block"
        />

        <div>
          {properties === null ? (
            <div className="flex justify-center py-24">
              <Loader2 className="h-8 w-8 animate-spin text-navy-400" />
            </div>
          ) : view === 'map' ? (
            mapPoints.length === 0 ? (
              <div className="card p-10 text-center text-gray-500">
                Aucun bien avec coordonnées GPS à afficher sur la carte.
              </div>
            ) : (
              <MapView points={mapPoints} />
            )
          ) : properties.length === 0 ? (
            <div className="card p-10 text-center text-gray-500">
              Aucun bien ne correspond à votre recherche. Essayez d'élargir vos filtres.
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {properties.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  favorited={favorites.has(p.id)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full w-80 max-w-[85%] overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Filtres</h2>
              <button onClick={() => setShowFilters(false)} aria-label="Fermer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <FiltersPanel
              filters={filters}
              setFilter={setFilter}
              cities={cities}
              neighborhoods={neighborhoods}
              className=""
            />
            <button onClick={() => setShowFilters(false)} className="btn-primary mt-4 w-full">
              Voir les résultats
            </button>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setShowFilters(false)} />
        </div>
      )}
    </div>
  );
}

function FiltersPanel({
  filters,
  setFilter,
  cities,
  neighborhoods,
  className,
}: {
  filters: typeof filtersShape;
  setFilter: (key: string, value: string | boolean) => void;
  cities: City[];
  neighborhoods: Neighborhood[];
  className?: string;
}) {
  return (
    <aside className={`card h-fit space-y-4 p-5 ${className ?? ''}`}>
      <h2 className="font-display text-base font-bold text-navy-900">Filtres</h2>

      <div>
        <label className="label">Transaction</label>
        <select className="input" value={filters.listing} onChange={(e) => setFilter('listing', e.target.value)}>
          <option value="sale">Acheter</option>
          <option value="rent">Louer</option>
        </select>
      </div>

      <div>
        <label className="label">Type de bien</label>
        <select className="input" value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
          <option value="">Tous les types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>{PROPERTY_TYPE_LABELS[t]}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Ville</label>
        <select
          className="input"
          value={filters.city}
          onChange={(e) => {
            setFilter('city', e.target.value);
            setFilter('quartier', '');
          }}
        >
          <option value="">Toutes les villes</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Quartier</label>
        <select
          className="input"
          value={filters.quartier}
          onChange={(e) => setFilter('quartier', e.target.value)}
          disabled={!filters.city}
        >
          <option value="">Tous les quartiers</option>
          {neighborhoods.map((n) => (
            <option key={n.id} value={n.id}>{n.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Prix min (FCFA)</label>
          <input type="number" className="input" value={filters.minPrice}
            onChange={(e) => setFilter('minPrice', e.target.value)} placeholder="0" />
        </div>
        <div>
          <label className="label">Prix max (FCFA)</label>
          <input type="number" className="input" value={filters.maxPrice}
            onChange={(e) => setFilter('maxPrice', e.target.value)} placeholder="∞" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Chambres min.</label>
          <input type="number" className="input" value={filters.bedrooms}
            onChange={(e) => setFilter('bedrooms', e.target.value)} placeholder="0" />
        </div>
        <div>
          <label className="label">Surface min. (m²)</label>
          <input type="number" className="input" value={filters.minArea}
            onChange={(e) => setFilter('minArea', e.target.value)} placeholder="0" />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-navy-800">
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => setFilter('verifiedOnly', e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-navy-800"
        />
        Annonces vérifiées uniquement
      </label>

      <label className="flex items-center gap-2 text-sm text-navy-800">
        <input
          type="checkbox"
          checked={filters.availableOnly}
          onChange={(e) => setFilter('availableOnly', e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-navy-800"
        />
        Biens disponibles uniquement
      </label>
    </aside>
  );
}

const filtersShape = {} as {
  listing: string;
  type: string;
  city: string;
  quartier: string;
  minPrice: string;
  maxPrice: string;
  bedrooms: string;
  minArea: string;
  verifiedOnly: boolean;
  availableOnly: boolean;
};
