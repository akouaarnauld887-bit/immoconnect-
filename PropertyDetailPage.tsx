import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  BedDouble,
  Bath,
  Maximize,
  CalendarDays,
  BadgeCheck,
  Heart,
  Share2,
  MessageSquare,
  MessageCircle,
  Eye,
  Flag,
  Loader2,
  ChevronLeft,
  ChevronRight,
  PlayCircle,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { PropertyCard } from '@/components/PropertyCard';
import MapView from '@/components/MapView';
import {
  formatPrice,
  formatDate,
  PROPERTY_TYPE_LABELS,
  type Property,
  type Profile,
} from '@/lib/types';

export function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { session, profile } = useAuth();
  const navigate = useNavigate();

  const [property, setProperty] = useState<Property | null>(null);
  const [owner, setOwner] = useState<Profile | null>(null);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [isFav, setIsFav] = useState(false);
  const [imgIndex, setImgIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showVisitForm, setShowVisitForm] = useState(false);
  const [visitDate, setVisitDate] = useState('');
  const [visitMsg, setVisitMsg] = useState('');
  const [visitSent, setVisitSent] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const { data: p } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (!p) {
        setProperty(null);
        setLoading(false);
        return;
      }
      setProperty(p as Property);

      supabase
        .from('properties')
        .update({ views_count: (p.views_count ?? 0) + 1 })
        .eq('id', id)
        .then(() => {}); // eslint-disable-line

      const { data: ownerData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', p.owner_id)
        .maybeSingle();
      setOwner(ownerData);

      const { data: sim } = await supabase
        .from('properties')
        .select('*')
        .eq('status', 'published')
        .eq('property_type', p.property_type)
        .eq('listing_type', p.listing_type)
        .neq('id', p.id)
        .limit(3);
      setSimilar((sim as Property[]) ?? []);

      if (session) {
        const { data: fav } = await supabase
          .from('favorites')
          .select('property_id')
          .eq('user_id', session.user.id)
          .eq('property_id', id)
          .maybeSingle();
        setIsFav(!!fav);
      }
      setLoading(false);
    }
    void load();
  }, [id, session]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-400" />
      </div>
    );
  }

  if (!property) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold">Annonce introuvable</h1>
        <p className="mt-2 text-gray-600">Cette annonce n'existe pas ou a été retirée.</p>
        <Link to="/recherche" className="btn-primary mt-6">Voir les annonces</Link>
      </div>
    );
  }

  const images = property.images?.length
    ? property.images
    : ['https://images.pexels.com/photos/18896097/pexels-photo-18896097.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'];

  async function toggleFavorite() {
    if (!session) {
      navigate('/connexion');
      return;
    }
    const next = !isFav;
    setIsFav(next);
    if (next) {
      await supabase.from('favorites').insert({ user_id: session.user.id, property_id: property!.id });
    } else {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', session.user.id)
        .eq('property_id', property!.id);
    }
  }

  async function contactOwner() {
    if (!session) {
      navigate('/connexion');
      return;
    }
    if (!profile || profile.id === property!.owner_id) return;
    setContacting(true);
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .eq('property_id', property!.id)
      .eq('client_id', profile.id)
      .eq('owner_id', property!.owner_id)
      .maybeSingle();

    let convId = conv?.id;
    if (!convId) {
      const { data: newConv, error } = await supabase
        .from('conversations')
        .insert({
          property_id: property!.id,
          client_id: profile.id,
          owner_id: property!.owner_id,
        })
        .select('id')
        .single();
      if (error) {
        setContacting(false);
        return;
      }
      convId = newConv.id;
    }
    navigate(`/dashboard/messages?conv=${convId}`);
  }

  async function requestVisit(e: React.FormEvent) {
    e.preventDefault();
    if (!session) {
      navigate('/connexion');
      return;
    }
    if (!profile || !visitDate) return;
    const { error } = await supabase.from('visit_requests').insert({
      property_id: property!.id,
      client_id: profile.id,
      owner_id: property!.owner_id,
      preferred_date: visitDate,
      message: visitMsg || null,
    });
    if (!error) {
      setVisitSent(true);
      setShowVisitForm(false);
    }
  }

  async function reportProperty() {
    if (!session) {
      navigate('/connexion');
      return;
    }
    if (!profile) return;
    const reason = window.prompt('Pourquoi signalez-vous cette annonce ?');
    if (!reason) return;
    await supabase.from('property_reports').insert({
      property_id: property!.id,
      reporter_id: profile.id,
      reason,
    });
    setReported(true);
  }

  function share() {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: property!.title, url }).catch(() => {});
    } else {
      navigator.clipboard.writeText(url);
      alert('Lien copié dans le presse-papiers !');
    }
  }

  function whatsappHref() {
    const phone = owner?.whatsapp || owner?.phone;
    if (!phone) return null;
    const digits = phone.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Bonjour, je suis intéressé par votre annonce « ${property!.title} » sur IMMO CONNECT.`
    );
    return `https://wa.me/${digits}?text=${text}`;
  }

  const wa = whatsappHref();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Gallery */}
      <div className="relative overflow-hidden rounded-2xl bg-gray-100">
        <img
          src={images[imgIndex]}
          alt={property.title}
          className="h-[300px] w-full object-cover sm:h-[460px]"
        />
        {images.length > 1 && (
          <>
            <button
              onClick={() => setImgIndex((imgIndex - 1 + images.length) % images.length)}
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"
              aria-label="Photo précédente"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={() => setImgIndex((imgIndex + 1) % images.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow hover:bg-white"
              aria-label="Photo suivante"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 w-6 rounded-full ${i === imgIndex ? 'bg-gold-500' : 'bg-white/60'}`}
                />
              ))}
            </div>
          </>
        )}
        {property.video_url && (
          <a
            href={property.video_url}
            target="_blank"
            rel="noreferrer"
            className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-navy-950/80 px-4 py-2 text-sm font-medium text-white hover:bg-navy-950"
          >
            <PlayCircle className="h-4 w-4" /> Voir la vidéo
          </a>
        )}
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setImgIndex(i)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${
                i === imgIndex ? 'border-gold-500' : 'border-transparent opacity-70'
              }`}
            >
              <img src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge bg-navy-100 text-navy-800">
              {PROPERTY_TYPE_LABELS[property.property_type]}
            </span>
            <span className="badge bg-gold-100 text-gold-800">
              {property.listing_type === 'sale' ? 'À vendre' : 'À louer'}
            </span>
            {property.is_verified && (
              <span className="badge bg-emerald-100 text-emerald-800">
                <BadgeCheck className="h-3.5 w-3.5" /> Annonce vérifiée
              </span>
            )}
            {!property.available && (
              <span className="badge bg-red-100 text-red-700">Indisponible</span>
            )}
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold text-navy-900 sm:text-3xl">
            {property.title}
          </h1>
          <p className="mt-2 flex items-center gap-1.5 text-gray-500">
            <MapPin className="h-4 w-4" />
            {property.neighborhood_name ? `${property.neighborhood_name}, ` : ''}
            {property.city_name ?? 'Congo'}
            {property.address ? ` — ${property.address}` : ''}
          </p>

          <p className="mt-4 font-display text-3xl font-bold text-navy-900">
            {formatPrice(property.price, property.listing_type)}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: <BedDouble className="h-5 w-5" />, label: 'Chambres', value: property.bedrooms },
              { icon: <Bath className="h-5 w-5" />, label: 'Salles de bain', value: property.bathrooms },
              { icon: <Maximize className="h-5 w-5" />, label: 'Superficie', value: property.area_m2 ? `${property.area_m2} m²` : '—' },
              { icon: <Eye className="h-5 w-5" />, label: 'Vues', value: property.views_count },
            ].map((s) => (
              <div key={s.label} className="card flex items-center gap-3 p-4">
                <span className="text-navy-500">{s.icon}</span>
                <div>
                  <p className="text-xs text-gray-500">{s.label}</p>
                  <p className="font-semibold text-navy-900">{s.value}</p>
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-8 font-display text-xl font-bold">Description</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">
            {property.description || 'Aucune description fournie.'}
          </p>

          {property.features?.length > 0 && (
            <>
              <h2 className="mt-8 font-display text-xl font-bold">Caractéristiques</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {property.features.map((f) => (
                  <span key={f} className="badge bg-navy-50 text-navy-800 ring-1 ring-navy-100">
                    {f}
                  </span>
                ))}
              </div>
            </>
          )}

          {(property.latitude != null || property.longitude != null) && (
            <>
              <h2 className="mt-8 font-display text-xl font-bold">Localisation</h2>
              <div className="mt-3">
                <MapView
                  points={[
                    {
                      id: property.id,
                      title: property.title,
                      priceLabel: formatPrice(property.price, property.listing_type),
                      latitude: property.latitude,
                      longitude: property.longitude,
                      image: images[0],
                    },
                  ]}
                />
              </div>
            </>
          )}

          <p className="mt-6 flex items-center gap-1.5 text-sm text-gray-400">
            <CalendarDays className="h-4 w-4" /> Publiée le {formatDate(property.created_at)}
          </p>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-3">
              {owner?.avatar_url ? (
                <img src={owner.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-navy-100 font-display font-bold text-navy-700">
                  {(owner?.full_name || '?').charAt(0).toUpperCase()}
                </span>
              )}
              <div>
                <p className="flex items-center gap-1.5 font-semibold text-navy-900">
                  {owner?.full_name || 'Propriétaire'}
                  {owner?.verification_status === 'verified' && (
                    <BadgeCheck className="h-4 w-4 text-gold-500" />
                  )}
                </p>
                <p className="text-xs text-gray-500">
                  {owner?.verification_status === 'verified'
                    ? 'Propriétaire vérifié'
                    : 'Propriétaire'}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button onClick={contactOwner} disabled={contacting} className="btn-primary w-full">
                <MessageSquare className="h-4 w-4" /> Contacter le propriétaire
              </button>
              {wa && (
                <a href={wa} target="_blank" rel="noreferrer" className="btn-outline w-full">
                  <MessageCircle className="h-4 w-4 text-emerald-600" /> Envoyer un message WhatsApp
                </a>
              )}
              <button
                onClick={() => (session ? setShowVisitForm(!showVisitForm) : navigate('/connexion'))}
                className="btn-outline w-full"
              >
                <CalendarDays className="h-4 w-4" /> Demander une visite
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={toggleFavorite} className="btn-outline w-full">
                  <Heart className={`h-4 w-4 ${isFav ? 'fill-red-500 text-red-500' : ''}`} />
                  {isFav ? 'Favori' : 'Favoris'}
                </button>
                <button onClick={share} className="btn-outline w-full">
                  <Share2 className="h-4 w-4" /> Partager
                </button>
              </div>
            </div>

            {showVisitForm && !visitSent && (
              <form onSubmit={requestVisit} className="mt-4 space-y-3 border-t border-gray-100 pt-4">
                <div>
                  <label className="label">Date souhaitée</label>
                  <input
                    type="date"
                    required
                    className="input"
                    value={visitDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => setVisitDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Message (optionnel)</label>
                  <textarea
                    className="input"
                    rows={2}
                    value={visitMsg}
                    onChange={(e) => setVisitMsg(e.target.value)}
                    placeholder="Bonjour, je souhaite visiter votre bien…"
                  />
                </div>
                <button type="submit" className="btn-gold w-full">Envoyer la demande</button>
              </form>
            )}
            {visitSent && (
              <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
                Demande de visite envoyée. Le propriétaire vous répondra bientôt.
              </p>
            )}
          </div>

          <button
            onClick={reportProperty}
            disabled={reported}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-60"
          >
            <Flag className="h-4 w-4" />
            {reported ? 'Annonce signalée' : 'Signaler cette annonce'}
          </button>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold text-navy-900">Biens similaires</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
