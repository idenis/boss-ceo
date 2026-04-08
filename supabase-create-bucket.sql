-- Run this in the Supabase SQL Editor to create the captures bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('captures', 'captures', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload to their own folder
CREATE POLICY "Users upload captures"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'captures'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Allow public read for shared captures
CREATE POLICY "Public read captures"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'captures');

-- Allow users to delete their own captures
CREATE POLICY "Users delete own captures"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'captures'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
