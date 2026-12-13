-- Profile cosmetics a user picks from the game's catalog. They live in their own
-- columns because sign-in rewrites display_name and avatar_url from the provider.
ALTER TABLE users ADD COLUMN avatar_slug TEXT;
ALTER TABLE users ADD COLUMN frame_slug TEXT;
ALTER TABLE users ADD COLUMN title_slug TEXT;
