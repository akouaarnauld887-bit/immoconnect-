import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  BedDouble,
  Bath,
  Maximize,
  BadgeCheck,
  Heart,
  Eye,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import {
  formatPrice,
  PROPERTY_TYPE_LABELS,
  type Property,
} from '@/lib/types';

interface Props {
  property: Property;
  favorited?: boolean;
  onToggleFavorite?: (id: string) => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523217582562-09d0def993a6?w=800&q=80';

export function PropertyCard({ property, favorited = false, onToggleFavorite }: Props) {
  const { session } = useAuth();
  const [isFav, setIsFav] = useState(favorited);
  const image = property.images?.[0] ?? FALLBACK_IMAGE;

  useEffect(() => setIsFav(favorited), [favorited]);

  async function toggleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!session) return;
    const next = !isFav;
    setIsFav(next);
    if (next) {
      await supabase
        .from('favorites')
        .insert({ user_id: session.user.id, property_id: property.id });
    } else {
      await supabase
        .from('favorites')
        .delete()
        .eq('user_id', session.user.id)
        .eq('property_id', property.id);
    }
    onToggleFavorite?.(property.id);
  }

  return (
    <Link
      to={`/biens/${property.id}`}
      className="group card block overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-card-hover"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <img
          src={image}
          alt={property.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex gap-2">
          <span className="badge bg-navy-900/90 text-white">
            {PROPERTY_TYPE_LABELS[property.property_type]}
          </span>
          {property.is_verified && (
            <span className="badge bg-gold-500 text-navy-950">
              <BadgeCheck className="h-3.5 w-3.5" /> Vérifié
            </span>
          )}
        </div>
        {session && (
          <button
            onClick={toggleFavorite}
            aria-label="Ajouter aux favoris"
            className={`absolute right-3 top-3 rounded-full p-2 shadow transition ${
              isFav ? 'bg-red-500 text-white' : 'bg-white/90 text-navy-800 hover:bg-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        )}
        <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-1.5 text-sm font-bold text-navy-900">
          {formatPrice(property.price, property.listing_type)}
        </div>
      </div>

      <div className="p-4">
        <h3 className="line-clamp-1 font-display text-base font-semibold text-navy-900 group-hover:text-navy-700">
          {property.title}
        </h3>
        <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
          <MapPin className="h-4 w-4 shrink-0" />
          {property.neighborhood_name ? `${property.neighborhood_name}, ` : ''}
          {property.city_name ?? 'Congo'}
        </p>
        <div className="mt-3 flex items-center gap-4 border-t border-gray-100 pt-3 text-xs text-gray-600">
          {property.bedrooms > 0 && (
            <span className="flex items-center gap-1">
              <BedDouble className="h-4 w-4 text-navy-500" />
              {property.bedrooms} ch.
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="flex items-center gap-1">
              <Bath className="h-4 w-4 text-navy-500" />
              {property.bathrooms} s.d.b.
            </span>
          )}
          {property.area_m2 != null && (
            <span className="flex items-center gap-1">
              <Maximize className="h-4 w-4 text-navy-500" />
              {property.area_m2} m²
            </span>
          )}
          <span className="ml-auto flex items-center gap-1 text-gray-400">
            <Eye className="h-4 w-4" />
            {property.views_count}
          </span>
        </div>
      </div>
    </Link>
  );
}
