/*
# Compartiment de stockage "media" pour photos et documents

1. Storage
- Création du bucket public `media` (photos de biens, avatars, documents de vérification).
- Les fichiers sont stockés par dossier utilisateur : `<user_id>/<fichier>`.

2. Sécurité
- Lecture publique des fichiers (URLs publiques des photos d'annonces).
- Chaque utilisateur authentifié ne peut déposer des fichiers QUE dans son
  propre dossier `<user_id>/` (vérifié avec auth.uid()).
- Suppression réservée au propriétaire du dossier et au staff.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "media_public_read" ON storage.objects;
CREATE POLICY "media_public_read" ON storage.objects
FOR SELECT TO anon, authenticated
USING (bucket_id = 'media');

DROP POLICY IF EXISTS "media_user_upload_own_folder" ON storage.objects;
CREATE POLICY "media_user_upload_own_folder" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

DROP POLICY IF EXISTS "media_user_delete_own" ON storage.objects;
CREATE POLICY "media_user_delete_own" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] = auth.uid()::text
);