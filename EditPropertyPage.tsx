import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { Loader2, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import {
  PROPERTY_TYPE_LABELS,
  FEATURE_OPTIONS,
  type City,
  type Neighborhood,
  type Property,
  type PropertyType,
  type ListingType,
} from '@/lib/types';

export function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState<City[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [images, setImages] = useState<string[]>([]);

  const [form, setForm] = useState({
    title: '',
    description: '',
    propertyType: 'house' as PropertyType,
    listingType: 'sale' as ListingType,
    price: '',
    cityId: '',
    neighborhoodId: '',
    address: '',
    latitude: '',
    longitude: '',
    area: '',
    bedrooms: '0',
    bathrooms: '0',
    features: [] as string[],
    videoUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('cities').select('*').order('name').then(({ data }) => setCities(data ?? []));
  }, []);

  useEffect(() => {
    async function load() {
      const { data: p } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!p || (p as Property).owner_id !== profile?.id) {
        navigate('/dashboard');
        return;
      }
      const prop = p as Property;
      setImages(prop.images ?? []);
      setForm({
        title: prop.title,
        description: prop.description,
        propertyType: prop.property_type,
        listingType: prop.listing_type,
        price: String(prop.price),
        cityId: prop.city_id,
        neighborhoodId: prop.neighborhood_id ?? '',
        address: prop.address ?? '',
        latitude: prop.latitude != null ? String(prop.latitude) : '',
        longitude: prop.longitude != null ? String(prop.longitude) : '',
        area: prop.area_m2 != null ? String(prop.area_m2) : '',
        bedrooms: String(prop.bedrooms),
        bathrooms: String(prop.bathrooms),
        features: prop.features ?? [],
        videoUrl: prop.video_url ?? '',
      });
      setLoading(false);
    }
    if (profile) void load();
  }, [id, profile, navigate]);

  useEffect(() => {
    if (!form.cityId) {
      setNeighborhoods([]);
      return;
    }
    supabase
      .from('neighborhoods')
      .select('*')
      .eq('city_id', form.cityId)
      .order('name')
      .then(({ data }) => setNeighborhoods(data ?? []));
  }, [form.cityId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const city = cities.find((c) => c.id === form.cityId);
    const hood = neighborhoods.find((n) => n.id === form.neighborhoodId);

    const { error } = await supabase
      .from('properties')
      .update({
        title: form.title,
        description: form.description,
        property_type: form.propertyType,
        listing_type: form.listingType,
        price: Number(form.price),
        city_id: form.cityId,
        neighborhood_id: form.neighborhoodId || null,
        city_name: city?.name ?? null,
        neighborhood_name: hood?.name ?? null,
        address: form.address || null,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
        area_m2: form.area ? Number(form.area) : null,
        bedrooms: Number(form.bedrooms) || 0,
        bathrooms: Number(form.bathrooms) || 0,
        features: form.features,
        images,
        video_url: form.videoUrl || null,
      })
      .eq('id', id);

    setSaving(false);
    if (error) setError('Enregistrement impossible. Vérifiez les champs.');
    else navigate('/dashboard');
  }

  if (loading) {
    return <Loader2 className="mx-auto mt-24 h-8 w-8 animate-spin text-navy-400" />;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
          Modifier l'annonce
        </h1>
        <Link to="/dashboard" className="btn-outline text-xs">Retour</Link>
      </div>

      <form onSubmit={handleSave} className="mt-8 space-y-6">
        <section className="card space-y-4 p-6">
          <div>
            <label className="label">Titre *</label>
            <input required className="input" maxLength={100} value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Type de bien *</label>
              <select className="input" value={form.propertyType}
                onChange={(e) => setForm({ ...form, propertyType: e.target.value as PropertyType })}>
                {Object.entries(PROPERTY_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Transaction *</label>
              <select className="input" value={form.listingType}
                onChange={(e) => setForm({ ...form, listingType: e.target.value as ListingType })}>
                <option value="sale">Vente</option>
                <option value="rent">Location</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Description *</label>
            <textarea required className="input" rows={5} value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Prix FCFA *</label>
              <input required type="number" min={0} className="input" value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <label className="label">Superficie (m²)</label>
              <input type="number" min={0} className="input" value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })} />
            </div>
            <div>
              <label className="label">Chambres</label>
              <input type="number" min={0} className="input" value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })} />
            </div>
            <div>
              <label className="label">Salles de bain</label>
              <input type="number" min={0} className="input" value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Caractéristiques</label>
            <div className="flex flex-wrap gap-2">
              {FEATURE_OPTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      features: prev.features.includes(f)
                        ? prev.features.filter((x) => x !== f)
                        : [...prev.features, f],
                    }))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-sm transition ${
                    form.features.includes(f)
                      ? 'border-navy-800 bg-navy-800 text-white'
                      : 'border-gray-200 bg-white text-navy-800 hover:border-navy-400'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="card space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Ville *</label>
              <select required className="input" value={form.cityId}
                onChange={(e) => setForm({ ...form, cityId: e.target.value, neighborhoodId: '' })}>
                <option value="">Choisir une ville</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quartier</label>
              <select className="input" value={form.neighborhoodId}
                onChange={(e) => setForm({ ...form, neighborhoodId: e.target.value })}
                disabled={!form.cityId}>
                <option value="">Choisir un quartier</option>
                {neighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Adresse / repère</label>
            <input className="input" value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Latitude GPS</label>
              <input type="number" step="any" className="input" value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
            </div>
            <div>
              <label className="label">Longitude GPS</label>
              <input type="number" step="any" className="input" value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Lien vidéo</label>
            <input type="url" className="input" value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} />
          </div>
        </section>

        <section className="card p-6">
          <p className="label">Photos actuelles</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {images.map((img, i) => (
              <div key={i} className="group relative overflow-hidden rounded-xl">
                <img src={img} alt="" className="aspect-square w-full object-cover" />
                <button
                  type="button"
                  onClick={() => setImages(images.filter((_, j) => j !== i))}
                  className="absolute right-1 top-1 rounded-full bg-red-500 p-1 text-white"
                  aria-label="Retirer la photo"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            Pour ajouter de nouvelles photos, utilisez la publication puis remplacez-les ici après upload,
            ou supprimez une photo et recréez-la depuis le formulaire de publication.
          </p>
        </section>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={saving} className="btn-gold w-full sm:w-auto sm:px-10">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Enregistrer les modifications'}
        </button>
      </form>
    </div>
  );
}
