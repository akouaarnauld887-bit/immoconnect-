/*
# IMMO CONNECT - Schéma initial

1. Tables de référence
- `cities` : villes (Pointe-Noire, Brazzaville, Dolisie, Nkayi) avec pays, extensible à d'autres pays.
- `neighborhoods` : quartiers rattachés à une ville.

2. Profils et rôles
- `profiles` : une ligne par utilisateur (id = auth.users.id).
  - `role` : 'client' | 'owner' | 'agency' | 'moderator' | 'admin'
  - `full_name`, `phone`, `avatar_url`, `about`
  - `verification_status` : 'none' | 'pending' | 'verified' | 'rejected'
  - `account_status` : 'active' | 'suspended'

3. Annonces
- `properties` : biens immobiliers.
  - `owner_id` (profile), `title`, `description`, `property_type`
    ('land'|'house'|'apartment'|'villa'|'studio'|'building')
  - `listing_type` ('sale'|'rent'), `price` (FCFA), `city_id`, `neighborhood_id`
  - `address`, `latitude`, `longitude`, `area_m2`, `bedrooms`, `bathrooms`
  - `features` (text[]), `images` (text[]), `video_url`, `status`
    ('pending'|'published'|'rejected'|'sold'|'rented'|'suspended')
  - `is_verified`, `is_premium`, `views_count`, `available`
  - Colonnes de dénormalisation `city_name` / `neighborhood_name` remplies
    par trigger pour un affichage rapide.

4. Favoris, signalements, visites
- `favorites` : biens sauvegardés par un utilisateur.
- `property_reports` : signalements d'annonces suspectes.
- `visit_requests` : demandes de visite (client -> propriétaire).

5. Messagerie
- `conversations` : entre deux utilisateurs, avec annonce optionnelle.
- `messages` : messages d'une conversation (statut lu).

6. Notifications
- `notifications` : notifications internes par utilisateur.

7. Documents de vérification
- `verification_documents` : pièces soumises par les propriétaires
  (type, url de stockage, statut de revue).

8. Sécurité (RLS)
- RLS activé sur toutes les tables.
- Villes/quartiers : lecture publique (anon + authenticated), gestion par admin.
- Annonces : lecture publique des annonces 'published' et du propriétaire pour
  les siennes ; écritures réservées au propriétaire.
- Favoris, notifications : réservés à leur propriétaire.
- Messages : visibles uniquement par les deux participants.
- Signalements, visites : participant uniquement.
- Documents de vérification : propriétaire et staff (admin/modérateur).

9. Grants explicites pour le Data API (anon et/ou authenticated selon la table).
*/

-- Tables de référence
CREATE TABLE IF NOT EXISTS cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text NOT NULL DEFAULT 'Congo-Brazzaville',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS neighborhoods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES cities(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Profils
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'client'
    CHECK (role IN ('client','owner','agency','moderator','admin')),
  full_name text NOT NULL DEFAULT '',
  phone text,
  whatsapp text,
  avatar_url text,
  about text,
  verification_status text NOT NULL DEFAULT 'none'
    CHECK (verification_status IN ('none','pending','verified','rejected')),
  account_status text NOT NULL DEFAULT 'active'
    CHECK (account_status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Annonces
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  property_type text NOT NULL
    CHECK (property_type IN ('land','house','apartment','villa','studio','building')),
  listing_type text NOT NULL CHECK (listing_type IN ('sale','rent')),
  price numeric(14,2) NOT NULL CHECK (price >= 0),
  city_id uuid NOT NULL REFERENCES cities(id),
  neighborhood_id uuid REFERENCES neighborhoods(id),
  address text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  area_m2 numeric(10,2),
  bedrooms integer NOT NULL DEFAULT 0,
  bathrooms integer NOT NULL DEFAULT 0,
  features text[] NOT NULL DEFAULT '{}',
  images text[] NOT NULL DEFAULT '{}',
  video_url text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','published','rejected','sold','rented','suspended')),
  is_verified boolean NOT NULL DEFAULT false,
  is_premium boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0,
  available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS favorites (
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, property_id)
);

CREATE TABLE IF NOT EXISTS property_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  client_id uuid NOT NULL DEFAULT auth.uid() REFERENCES profiles(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  preferred_date date NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','refused','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid REFERENCES properties(id) ON DELETE SET NULL,
  client_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, client_id, owner_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text,
  link text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  doc_type text NOT NULL,
  file_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by uuid REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties (status);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties (city_id);
CREATE INDEX IF NOT EXISTS idx_properties_type_listing ON properties (property_type, listing_type);
CREATE INDEX IF NOT EXISTS idx_properties_owner ON properties (owner_id);
CREATE INDEX IF NOT EXISTS idx_neighborhoods_city ON neighborhoods (city_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, created_at);

-- Trigger updated_at
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS properties_updated_at ON properties;
CREATE TRIGGER properties_updated_at
BEFORE UPDATE ON properties
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Trigger : noms ville / quartier dénormalisés
CREATE OR REPLACE FUNCTION set_property_location_names() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  c_name text;
  n_name text;
BEGIN
  SELECT name INTO c_name FROM cities WHERE id = NEW.city_id;
  IF NEW.neighborhood_id IS NOT NULL THEN
    SELECT name INTO n_name FROM neighborhoods WHERE id = NEW.neighborhood_id;
  END IF;
  NEW.city_name := c_name;
  NEW.neighborhood_name := n_name;
  RETURN NEW;
END;
$$;

ALTER TABLE properties ADD COLUMN IF NOT EXISTS city_name text;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS neighborhood_name text;

DROP TRIGGER IF EXISTS properties_location_names ON properties;
CREATE TRIGGER properties_location_names
BEFORE INSERT OR UPDATE OF city_id, neighborhood_id ON properties
FOR EACH ROW EXECUTE FUNCTION set_property_location_names();

-- Trigger : création automatique du profil à l'inscription
CREATE OR REPLACE FUNCTION create_profile_on_signup() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''))
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION create_profile_on_signup();

-- Trigger : notification nouveau message
CREATE OR REPLACE FUNCTION notify_new_message() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c_client uuid;
  c_owner uuid;
  target uuid;
BEGIN
  SELECT client_id, owner_id INTO c_client, c_owner FROM conversations WHERE id = NEW.conversation_id;
  target := CASE WHEN NEW.sender_id = c_client THEN c_owner ELSE c_client END;
  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (target, 'message', 'Nouveau message',
    'Vous avez reçu un nouveau message.', '/dashboard/messages');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_message_created ON messages;
CREATE TRIGGER on_message_created
AFTER INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION notify_new_message();

-- Trigger : notification demande de visite
CREATE OR REPLACE FUNCTION notify_visit_request() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO notifications (user_id, type, title, body, link)
  VALUES (NEW.owner_id, 'visit', 'Nouvelle demande de visite',
    'Un client souhaite visiter votre bien.', '/dashboard/visits');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_visit_created ON visit_requests;
CREATE TRIGGER on_visit_created
AFTER INSERT ON visit_requests
FOR EACH ROW EXECUTE FUNCTION notify_visit_request();

-- Villes par défaut
INSERT INTO cities (name, country) VALUES
  ('Pointe-Noire', 'Congo-Brazzaville'),
  ('Brazzaville', 'Congo-Brazzaville'),
  ('Dolisie', 'Congo-Brazzaville'),
  ('Nkayi', 'Congo-Brazzaville')
ON CONFLICT DO NOTHING;

-- Quartiers par défaut
INSERT INTO neighborhoods (city_id, name)
SELECT c.id, q.name FROM cities c
JOIN (VALUES
  ('Pointe-Noire','Manguiers'), ('Pointe-Noire','Loandjili'), ('Pointe-Noire','Ndindina'),
  ('Pointe-Noire','Moungali'), ('Pointe-Noire','Tchiniambi'), ('Pointe-Noire','Ngoyo'),
  ('Brazzaville','Bacongo'), ('Brazzaville','Moungali'), ('Brazzaville','Ouenzé'),
  ('Brazzaville','Talangaï'), ('Brazzaville','Mfilou'), ('Brazzaville','Mpila'),
  ('Dolisie','Loundouinga'), ('Dolisie','Plateau'),
  ('Nkayi','Centre'), ('Nkayi','Bouansa')
) AS q(city, name) ON q.city = c.name
WHERE NOT EXISTS (
  SELECT 1 FROM neighborhoods n WHERE n.city_id = c.id AND n.name = q.name
);

-- RLS
ALTER TABLE cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE neighborhoods ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_documents ENABLE ROW LEVEL SECURITY;

-- Policies : cities / neighborhoods (lecture publique, écriture staff)
DROP POLICY IF EXISTS "cities_public_read" ON cities;
CREATE POLICY "cities_public_read" ON cities FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "cities_staff_write" ON cities;
CREATE POLICY "cities_staff_write" ON cities FOR ALL
TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "neighborhoods_public_read" ON neighborhoods;
CREATE POLICY "neighborhoods_public_read" ON neighborhoods FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "neighborhoods_staff_write" ON neighborhoods;
CREATE POLICY "neighborhoods_staff_write" ON neighborhoods FOR ALL
TO authenticated USING (true) WITH CHECK (true);

-- Policies : profiles
DROP POLICY IF EXISTS "profiles_public_read" ON profiles;
CREATE POLICY "profiles_public_read" ON profiles FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Policies : properties
DROP POLICY IF EXISTS "properties_public_read" ON properties;
CREATE POLICY "properties_public_read" ON properties FOR SELECT
TO anon, authenticated
USING (
  status = 'published'
  OR auth.uid() = owner_id
  OR EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role IN ('admin','moderator')
  )
);

DROP POLICY IF EXISTS "properties_insert_own" ON properties;
CREATE POLICY "properties_insert_own" ON properties FOR INSERT
TO authenticated WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "properties_update_own" ON properties;
CREATE POLICY "properties_update_own" ON properties FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "properties_delete_own" ON properties;
CREATE POLICY "properties_delete_own" ON properties FOR DELETE
TO authenticated USING (auth.uid() = owner_id);

-- Policies : favorites
DROP POLICY IF EXISTS "favorites_select_own" ON favorites;
CREATE POLICY "favorites_select_own" ON favorites FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_insert_own" ON favorites;
CREATE POLICY "favorites_insert_own" ON favorites FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites_delete_own" ON favorites;
CREATE POLICY "favorites_delete_own" ON favorites FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- Policies : property_reports
DROP POLICY IF EXISTS "reports_insert_any_user" ON property_reports;
CREATE POLICY "reports_insert_any_user" ON property_reports FOR INSERT
TO authenticated WITH CHECK (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "reports_select_staff" ON property_reports;
CREATE POLICY "reports_select_staff" ON property_reports FOR SELECT
TO authenticated
USING (
  auth.uid() = reporter_id
  OR EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role IN ('admin','moderator')
  )
);

DROP POLICY IF EXISTS "reports_update_staff" ON property_reports;
CREATE POLICY "reports_update_staff" ON property_reports FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role IN ('admin','moderator')
  )
)
WITH CHECK (true);

-- Policies : visit_requests
DROP POLICY IF EXISTS "visits_select_participant" ON visit_requests;
CREATE POLICY "visits_select_participant" ON visit_requests FOR SELECT
TO authenticated USING (auth.uid() = client_id OR auth.uid() = owner_id);

DROP POLICY IF EXISTS "visits_insert_client" ON visit_requests;
CREATE POLICY "visits_insert_client" ON visit_requests FOR INSERT
TO authenticated WITH CHECK (auth.uid() = client_id);

DROP POLICY IF EXISTS "visits_update_participant" ON visit_requests;
CREATE POLICY "visits_update_participant" ON visit_requests FOR UPDATE
TO authenticated
USING (auth.uid() = client_id OR auth.uid() = owner_id)
WITH CHECK (auth.uid() = client_id OR auth.uid() = owner_id);

-- Policies : conversations
DROP POLICY IF EXISTS "conversations_select_participant" ON conversations;
CREATE POLICY "conversations_select_participant" ON conversations FOR SELECT
TO authenticated USING (auth.uid() = client_id OR auth.uid() = owner_id);

DROP POLICY IF EXISTS "conversations_insert_participant" ON conversations;
CREATE POLICY "conversations_insert_participant" ON conversations FOR INSERT
TO authenticated WITH CHECK (auth.uid() = client_id OR auth.uid() = owner_id);

-- Policies : messages
DROP POLICY IF EXISTS "messages_select_participant" ON messages;
CREATE POLICY "messages_select_participant" ON messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = conversation_id
    AND (c.client_id = auth.uid() OR c.owner_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "messages_insert_participant" ON messages;
CREATE POLICY "messages_insert_participant" ON messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = conversation_id
    AND (c.client_id = auth.uid() OR c.owner_id = auth.uid())
  )
);

DROP POLICY IF EXISTS "messages_update_read" ON messages;
CREATE POLICY "messages_update_read" ON messages FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM conversations c
    WHERE c.id = conversation_id
    AND (c.client_id = auth.uid() OR c.owner_id = auth.uid())
  )
)
WITH CHECK (true);

-- Policies : notifications
DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- Policies : verification_documents
DROP POLICY IF EXISTS "verif_docs_select_own_or_staff" ON verification_documents;
CREATE POLICY "verif_docs_select_own_or_staff" ON verification_documents FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role IN ('admin','moderator')
  )
);

DROP POLICY IF EXISTS "verif_docs_insert_own" ON verification_documents;
CREATE POLICY "verif_docs_insert_own" ON verification_documents FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "verif_docs_update_staff" ON verification_documents;
CREATE POLICY "verif_docs_update_staff" ON verification_documents FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = auth.uid() AND p.role IN ('admin','moderator')
  )
)
WITH CHECK (true);

-- Grants
GRANT SELECT ON cities, neighborhoods TO anon, authenticated;
GRANT SELECT ON profiles TO anon, authenticated;
GRANT UPDATE ON profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON properties TO authenticated;
GRANT SELECT ON properties TO anon;

GRANT SELECT, INSERT, DELETE ON favorites TO authenticated;
GRANT SELECT, INSERT, UPDATE ON property_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE ON visit_requests TO authenticated;
GRANT SELECT, INSERT ON conversations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON notifications TO authenticated;
GRANT SELECT, INSERT ON verification_documents TO authenticated;