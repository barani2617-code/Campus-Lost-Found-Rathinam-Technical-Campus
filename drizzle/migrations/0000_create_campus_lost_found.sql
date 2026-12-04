CREATE TYPE public.app_role AS ENUM ('staff');
GRANT USAGE ON TYPE public.app_role TO authenticated, service_role;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can read their own role rows"
  ON public.user_roles FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE TABLE public.staff_email_allowlist (
  email text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT staff_email_allowlist_normalized_email CHECK (email = lower(btrim(email)))
);
GRANT ALL ON public.staff_email_allowlist TO service_role;
ALTER TABLE public.staff_email_allowlist ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.sync_staff_role_allowlist()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.email IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.staff_email_allowlist
    WHERE email = lower(btrim(NEW.email))
  ) THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'staff'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
  ELSE
    DELETE FROM public.user_roles
    WHERE user_id = NEW.id AND role = 'staff'::public.app_role;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.sync_staff_role_allowlist() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER sync_staff_role_from_auth_user
  AFTER INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.sync_staff_role_allowlist();

CREATE OR REPLACE FUNCTION public.grant_existing_staff_role_from_allowlist()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  SELECT id, 'staff'::public.app_role
  FROM auth.users
  WHERE lower(btrim(email)) = NEW.email
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_existing_staff_role_from_allowlist() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER grant_existing_staff_role_from_allowlist
  AFTER INSERT ON public.staff_email_allowlist
  FOR EACH ROW EXECUTE FUNCTION public.grant_existing_staff_role_from_allowlist();

CREATE TABLE public.found_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('Phone', 'ID Card', 'Keys', 'Calculator', 'Bag', 'Book', 'Other')),
  location_found text NOT NULL CHECK (char_length(btrim(location_found)) BETWEEN 1 AND 180),
  found_date date NOT NULL,
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1200),
  photo_key text NOT NULL CHECK (photo_key IN ('phone', 'keys', 'calculator', 'id-card', 'bag', 'water-bottle')),
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'claimed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.found_items TO anon, authenticated;
GRANT UPDATE ON public.found_items TO authenticated;
GRANT ALL ON public.found_items TO service_role;
ALTER TABLE public.found_items ENABLE ROW LEVEL SECURITY;
CREATE INDEX found_items_status_found_date_idx ON public.found_items (status, found_date DESC);
CREATE POLICY "Anyone can browse approved found items"
  ON public.found_items FOR SELECT TO anon
  USING (status = 'approved');
CREATE POLICY "Signed-in visitors and staff can read permitted found items"
  ON public.found_items FOR SELECT TO authenticated
  USING (
    status = 'approved'
    OR (select public.has_role((select auth.uid()), 'staff'::public.app_role))
  );
CREATE POLICY "Staff can update found item status"
  ON public.found_items FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'staff'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'staff'::public.app_role)));

INSERT INTO public.found_items (name, category, location_found, found_date, description, photo_key, status)
VALUES
  ('Blue Phone 13', 'Phone', 'Student Union — Room 204', DATE '2026-12-03', 'Blue smartphone in a clear case.', 'phone', 'approved'),
  ('Golden Keys', 'Keys', 'Library entrance steps', DATE '2026-12-02', 'Small key ring with a purple fob.', 'keys', 'approved'),
  ('Calculator', 'Calculator', 'Engineering Block — Lab 2', DATE '2026-12-02', 'Scientific calculator left on a desk.', 'calculator', 'approved'),
  ('ID Card', 'ID Card', 'Main entrance security desk', DATE '2026-12-01', 'Student ID card turned in to security.', 'id-card', 'approved'),
  ('Black Bag', 'Bag', 'Cafeteria seating area', DATE '2026-11-30', 'Black backpack found beside a table.', 'bag', 'approved'),
  ('Water Bottle', 'Other', 'Athletics building', DATE '2026-11-29', 'Reusable water bottle left near the entrance.', 'water-bottle', 'approved');

CREATE TABLE public.lost_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_name text NOT NULL CHECK (char_length(btrim(item_name)) BETWEEN 1 AND 120),
  category text NOT NULL CHECK (category IN ('Phone', 'ID Card', 'Keys', 'Calculator', 'Bag', 'Book', 'Other')),
  photo_path text,
  location_lost text NOT NULL CHECK (char_length(btrim(location_lost)) BETWEEN 1 AND 180),
  lost_date date NOT NULL,
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1200),
  contact_details text NOT NULL CHECK (char_length(btrim(contact_details)) BETWEEN 5 AND 240),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.lost_reports TO anon, authenticated;
GRANT SELECT, UPDATE ON public.lost_reports TO authenticated;
GRANT ALL ON public.lost_reports TO service_role;
ALTER TABLE public.lost_reports ENABLE ROW LEVEL SECURITY;
CREATE INDEX lost_reports_status_created_at_idx ON public.lost_reports (status, created_at DESC);
CREATE POLICY "Visitors can submit lost reports"
  ON public.lost_reports FOR INSERT TO anon, authenticated
  WITH CHECK (true);
CREATE POLICY "Staff can read private lost reports"
  ON public.lost_reports FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'staff'::public.app_role)));
CREATE POLICY "Staff can update lost report status"
  ON public.lost_reports FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'staff'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'staff'::public.app_role)));

CREATE POLICY "Visitors can upload private lost report photos"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'lost-report-photos' AND name LIKE 'reports/%');
CREATE POLICY "Staff can view private lost report photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'lost-report-photos'
    AND (select public.has_role((select auth.uid()), 'staff'::public.app_role))
  );