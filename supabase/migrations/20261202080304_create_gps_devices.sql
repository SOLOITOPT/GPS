/*
# Create gps_devices table (single-tenant, no auth)

1. New Tables
- `gps_devices`
  - `id` (uuid, primary key)
  - `imei` (text, not null, unique) — the 15-digit IMEI of the GPS tracker
  - `vehicle_name` (text, not null) — vehicle the tracker is assigned to (plate or name)
  - `brand` (text) — device brand / manufacturer
  - `model` (text) — device model
  - `sim_number` (text) — SIM card phone number inside the tracker
  - `status` (text, not null, default 'active') — one of: active, maintenance, inactive
  - `installed_at` (date) — installation date
  - `notes` (text) — free-form notes
  - `created_at` (timestamp, default now)

2. Security
- Enable RLS on `gps_devices`.
- Grant SELECT, INSERT, UPDATE, DELETE to `anon` + `authenticated` so the Data API can reach the table.
- Allow anon + authenticated CRUD because the app has no sign-in and the fleet data is intentionally shared within the company.

3. Notes
- IMEI is unique to prevent registering the same tracker twice.
- An index on `vehicle_name` speeds up searches by vehicle.
*/

CREATE TABLE IF NOT EXISTS gps_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  imei text NOT NULL UNIQUE,
  vehicle_name text NOT NULL,
  brand text,
  model text,
  sim_number text,
  status text NOT NULL DEFAULT 'active',
  installed_at date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gps_devices_vehicle_name ON gps_devices (vehicle_name);

ALTER TABLE gps_devices ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON gps_devices TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view gps devices" ON gps_devices;
CREATE POLICY "Anyone can view gps devices" ON gps_devices
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can insert gps devices" ON gps_devices;
CREATE POLICY "Anyone can insert gps devices" ON gps_devices
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update gps devices" ON gps_devices;
CREATE POLICY "Anyone can update gps devices" ON gps_devices
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete gps devices" ON gps_devices;
CREATE POLICY "Anyone can delete gps devices" ON gps_devices
FOR DELETE
TO anon, authenticated
USING (true);
