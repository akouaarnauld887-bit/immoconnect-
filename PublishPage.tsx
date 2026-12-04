import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, UploadCloud, X, MapPin } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { uploadFile } from '@/lib/storage';
import {
  PROPERTY_TYPE_LABELS,
  FEATURE_OPTIONS,
  type City,
  type Neighborhood,
  type PropertyType,
  type ListingType,
} from '@/lib/types';

export function PublishPage() {
  const navigate = useNavigate();
  const { session, profile } = useAuth();

  const [cities, setCities] = useState<City[]>([]);
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);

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
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('cities').select('*').order('name').then(({ data }) => setCities(data ?? []));
  }, []);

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

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0 || !profile) return;
    setUploading(true);
    try {
      for (const file of files) {
        if (images.length >= 10) break;
        const { publicUrl } = await uploadFile(file, profile.id);
        setImages((prev) => [...prev, publicUrl]);
      }
    } catch {
      setError("Échec de l'envoi des photos. Réessayez.");
    } finally {
      setUploading(false);
    }
  }

  function toggleFeature(f: string) {
    setForm((prev) => ({
      ...prev,
      features: prev.features.includes(f)
        ? prev.features.filter((x) => x !== f)
        : [...prev.features, f],
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!profile) {
      navigate('/connexion');
      return;
    }
    if (images.length === 0 && form.propertyType !== 'land') {
      setError('Ajoutez au moins une photographie du bien.');
      return;
    }

    setSubmitting(true);
    const city = cities.find((c) => c.id === form.cityId);
    const hood = neighborhoods.find((n) => n.id === form.neighborhoodId);

    const { error } = await supabase.from('properties').insert({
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
    });

    setSubmitting(false);
    if (error) {
      setError("Publication impossible : vérifiez les champs obligatoires.");
    } else {
      navigate('/dashboard');
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-navy-900 sm:text-3xl">
        Publier une annonce
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Votre annonce sera visible après validation par notre équipe (généralement sous 24h).
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-8">
        {/* Informations principales */}
        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">1. Le bien</h2>

          <div>
            <label className="label">Titre de l'annonce *</label>
            <input
              required
              className="input"
              maxLength={100}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Ex. : Villa moderne avec jardin à Loandjili"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Type de bien *</label>
              <select
                className="input"
                value={form.propertyType}
                onChange={(e) => setForm({ ...form, propertyType: e.target.value as PropertyType })}
              >
                {Object.entries(PROPERTY_TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Transaction *</label>
              <select
                className="input"
                value={form.listingType}
                onChange={(e) => setForm({ ...form, listingType: e.target.value as ListingType })}
              >
                <option value="sale">Vente</option>
                <option value="rent">Location</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label">Description du bien *</label>
            <textarea
              required
              className="input"
              rows={5}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Décrivez le bien : état, environnement, atouts, conditions…"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Prix en FCFA *</label>
              <input
                required
                type="number"
                min={0}
                className="input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder={form.listingType === 'rent' ? '250000' : '35000000'}
              />
              {form.listingType === 'rent' && (
                <p className="mt-1 text-xs text-gray-500">Loyer mensuel en FCFA.</p>
              )}
            </div>
            <div>
              <label className="label">Superficie (m²)</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.area}
                onChange={(e) => setForm({ ...form, area: e.target.value })}
                placeholder="500"
              />
            </div>
            <div>
              <label className="label">Chambres</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.bedrooms}
                onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Salles de bain</label>
              <input
                type="number"
                min={0}
                className="input"
                value={form.bathrooms}
                onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label">Caractéristiques</label>
            <div className="flex flex-wrap gap-2">
              {FEATURE_OPTIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleFeature(f)}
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

        {/* Localisation */}
        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">2. Localisation</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Ville *</label>
              <select
                required
                className="input"
                value={form.cityId}
                onChange={(e) => setForm({ ...form, cityId: e.target.value, neighborhoodId: '' })}
              >
                <option value="">Choisir une ville</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quartier</label>
              <select
                className="input"
                value={form.neighborhoodId}
                onChange={(e) => setForm({ ...form, neighborhoodId: e.target.value })}
                disabled={!form.cityId}
              >
                <option value="">Choisir un quartier</option>
                {neighborhoods.map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Adresse / repère</label>
            <input
              className="input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Ex. : Avenue Charles de Gaulle, près de la pharmacie"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Latitude GPS (optionnel)</label>
              <input
                type="number"
                step="any"
                className="input"
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                placeholder="-4.8200"
              />
            </div>
            <div>
              <label className="label">Longitude GPS (optionnel)</label>
              <input
                type="number"
                step="any"
                className="input"
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                placeholder="15.2250"
              />
            </div>
          </div>
          <p className="flex items-start gap-1.5 text-xs text-gray-500">
            <MapPin className="h-4 w-4 shrink-0" />
            Vous pouvez obtenir les coordonnées GPS depuis l'application Maps de votre téléphone
            (appui long sur le bien, puis copier les coordonnées).
          </p>
        </section>

        {/* Médias */}
        <section className="card space-y-4 p-6">
          <h2 className="font-display text-lg font-bold text-navy-900">3. Photos et vidéo</h2>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center transition hover:border-gold-500 hover:bg-gold-50">
            {uploading ? (
              <Loader2 className="h-8 w-8 animate-spin text-navy-500" />
            ) : (
              <>
                <UploadCloud className="h-8 w-8 text-navy-500" />
                <p className="mt-2 text-sm font-medium text-navy-800">
                  Cliquez pour ajouter des photos (jusqu'à 10)
                </p>
                <p className="text-xs text-gray-500">Format JPG ou PNG</p>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageUpload}
            />
          </label>

          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {images.map((img, i) => (
                <div key={i} className="group relative overflow-hidden rounded-xl">
                  <img src={img} alt="" className="aspect-square w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className="absolute right-1 top-1 rounded-full bg-red-500 p-1 text-white opacity-0 transition group-hover:opacity-100"
                    aria-label="Supprimer la photo"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="label">Lien vidéo (YouTube, Facebook…)</label>
            <input
              type="url"
              className="input"
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="https://youtube.com/watch?v=…"
            />
          </div>
        </section>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={submitting} className="btn-gold w-full sm:w-auto sm:px-10">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Soumettre l\'annonce'}
        </button>
      </form>
    </div>
  );
}
