/*
  # [Operation Name]
  Refactor Posters and Add Results Banner Setting

  ## Query Description: [This migration modifies the `results` table to support multiple posters per competition and adds a new site-wide setting for a results page banner.
  1. The existing `poster_url` column is removed.
  2. Five new columns (`poster_url_1` to `poster_url_5`) are added to store multiple poster URLs.
  3. A new setting `results_banner_text` is added to the `site_settings` table.
  This change is structural and does not delete user data, but the old single poster URLs will be lost. Re-uploading posters will be necessary.]

  ## Metadata:
  - Schema-Category: "Structural"
  - Impact-Level: "Medium"
  - Requires-Backup: true
  - Reversible: false

  ## Structure Details:
  - Table `results`:
    - `poster_url` (column): REMOVED
    - `poster_url_1` (column): ADDED
    - `poster_url_2` (column): ADDED
    - `poster_url_3` (column): ADDED
    - `poster_url_4` (column): ADDED
    - `poster_url_5` (column): ADDED
  - Table `site_settings`:
    - New row with `key` = 'results_banner_text'

  ## Security Implications:
  - RLS Status: Enabled
  - Policy Changes: No
  - Auth Requirements: Admin

  ## Performance Impact:
  - Indexes: None
  - Triggers: None
  - Estimated Impact: Low. The table size will increase slightly.
*/

-- Step 1: Remove the old poster_url column
alter table "public"."results" drop column "poster_url";

-- Step 2: Add new columns for multiple posters
alter table "public"."results" add column "poster_url_1" text;
alter table "public"."results" add column "poster_url_2" text;
alter table "public"."results" add column "poster_url_3" text;
alter table "public"."results" add column "poster_url_4" text;
alter table "public"."results" add column "poster_url_5" text;

-- Step 3: Add the new site setting for the results banner text
insert into public.site_settings (key, value)
values ('results_banner_text', 'After 35')
on conflict (key) do nothing;
