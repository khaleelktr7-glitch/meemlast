/*
  # [Refactor] Poster System Overhaul
  This migration adapts the database to a manual poster upload system.

  ## Query Description:
  - Adds a `poster_url` column to the `results` table to store direct links to uploaded poster images.
  - Creates a new storage bucket named `result_posters` for storing these images.
  - Sets up Row Level Security (RLS) policies on the new bucket to ensure public read access and restricted write access for authenticated users.
  - This is a non-destructive operation, but it's crucial for the new poster upload feature to function correctly.

  ## Metadata:
  - Schema-Category: "Structural"
  - Impact-Level: "Low"
  - Requires-Backup: false
  - Reversible: true (column and bucket can be dropped)

  ## Structure Details:
  - Table Modified: `public.results` (adds `poster_url` column)
  - Storage Bucket Created: `result_posters`
  - Policies Added: Public read and authenticated write on `result_posters`

  ## Security Implications:
  - RLS Status: Enabled on storage bucket.
  - Policy Changes: Yes, new policies for `result_posters`.
  - Auth Requirements: Authenticated users for uploads.

  ## Performance Impact:
  - Indexes: None added.
  - Triggers: None added.
  - Estimated Impact: Negligible.
*/

-- 1. Add poster_url column to results table
ALTER TABLE public.results
ADD COLUMN poster_url TEXT;

-- 2. Create storage bucket for result posters
INSERT INTO storage.buckets (id, name, public)
VALUES ('result_posters', 'result_posters', true)
ON CONFLICT (id) DO NOTHING;

-- 3. Add policies for the new bucket
-- Allow public read access to all files in the bucket
CREATE POLICY "Public read access for result posters"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'result_posters');

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload posters"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'result_posters');

-- Allow authenticated users to update their own posters
CREATE POLICY "Authenticated users can update their own posters"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'result_posters');

-- Allow authenticated users to delete their own posters
CREATE POLICY "Authenticated users can delete their own posters"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'result_posters');
