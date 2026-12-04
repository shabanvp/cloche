-- Allow public read access to published vendor storefront media (logos, covers, gallery images)
-- while keeping KYC/private documents restricted to owners/service role.
DROP POLICY IF EXISTS media_select_public_storefront ON media;
CREATE POLICY media_select_public_storefront ON media
    FOR SELECT USING (
        deleted_at IS NULL
        AND media_type IN ('image', 'video')
        AND (
            bucket_name IN ('vendor-logos', 'vendor-covers', 'vendor-gallery', 'partner-media')
            OR EXISTS (
                SELECT 1 FROM vendor_profiles vp
                WHERE vp.logo_media_id = media.id OR vp.cover_media_id = media.id
            )
            OR EXISTS (
                SELECT 1 FROM vendor_gallery vg
                WHERE vg.media_id = media.id
            )
        )
    );

