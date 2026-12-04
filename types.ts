export type UserRole = 'client' | 'owner' | 'agency' | 'moderator' | 'admin';
export type PropertyType = 'land' | 'house' | 'apartment' | 'villa' | 'studio' | 'building';
export type ListingType = 'sale' | 'rent';
export type PropertyStatus = 'pending' | 'published' | 'rejected' | 'sold' | 'rented' | 'suspended';
export type VerificationStatus = 'none' | 'pending' | 'verified' | 'rejected';

export interface City {
  id: string;
  name: string;
  country: string;
  created_at: string;
}

export interface Neighborhood {
  id: string;
  city_id: string;
  name: string;
  created_at: string;
}

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string | null;
  whatsapp: string | null;
  avatar_url: string | null;
  about: string | null;
  verification_status: VerificationStatus;
  account_status: 'active' | 'suspended';
  created_at: string;
}

export interface Property {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  property_type: PropertyType;
  listing_type: ListingType;
  price: number;
  city_id: string;
  neighborhood_id: string | null;
  city_name: string | null;
  neighborhood_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  area_m2: number | null;
  bedrooms: number;
  bathrooms: number;
  features: string[];
  images: string[];
  video_url: string | null;
  status: PropertyStatus;
  is_verified: boolean;
  is_premium: boolean;
  views_count: number;
  available: boolean;
  created_at: string;
  updated_at: string;
  owner?: Profile;
}

export interface Favorite {
  user_id: string;
  property_id: string;
  created_at: string;
  property?: Property;
}

export interface VisitRequest {
  id: string;
  property_id: string;
  client_id: string;
  owner_id: string;
  preferred_date: string;
  message: string | null;
  status: 'pending' | 'accepted' | 'refused' | 'cancelled';
  created_at: string;
  property?: Property;
  client?: Profile;
}

export interface Conversation {
  id: string;
  property_id: string | null;
  client_id: string;
  owner_id: string;
  created_at: string;
  property?: Property;
  client?: Profile;
  owner?: Profile;
  messages?: Message[];
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
}

export interface VerificationDocument {
  id: string;
  user_id: string;
  doc_type: string;
  file_url: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  created_at: string;
}

export interface PropertyReport {
  id: string;
  property_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
  property?: Property;
  reporter?: Profile;
}

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  land: 'Terrain',
  house: 'Maison',
  apartment: 'Appartement',
  villa: 'Villa',
  studio: 'Studio',
  building: 'Immeuble',
};

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  pending: 'En attente de validation',
  published: 'Publiée',
  rejected: 'Refusée',
  sold: 'Vendue',
  rented: 'Louée',
  suspended: 'Suspendue',
};

export const FEATURE_OPTIONS = [
  'Eau courante',
  'Électricité',
  'Parking',
  'Jardin',
  'Cuisine équipée',
  'Climatisation',
  'Clôture',
  'Piscine',
  'Ventilateurs',
  'Chauffe-eau',
  'Quartier calme',
  'Accès en dur',
];

export function formatPrice(price: number, listingType: ListingType): string {
  const formatted = new Intl.NumberFormat('fr-FR').format(price);
  return `${formatted} FCFA${listingType === 'rent' ? '/mois' : ''}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
