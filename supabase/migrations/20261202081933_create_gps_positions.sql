/*
# Create gps_positions table for device geolocation

1. New Tables
- `gps_positions`
  - `id` (uuid, primary key)
  - `device_id` (uuid, not null, foreign key to gps_devices, cascade delete)
  - `latitude` (double precision, not null)
  - `longitude` (double precision, not null)
  - `speed_kmh` (double precision) — speed reported by the tracker, optional
  - `recorded_at` (timestamptz, not null, default now) — time of the fix

2. Security
- Enable RLS on `gps_positions`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` so the Data API can reach the table.
- Allow anon + authenticated writes because the app has no sign-in (single-tenant, company-internal).
- An index on (device_id, recorded_at) speeds up "latest position per device" queries.

3. Notes
- Positions are deleted when their device is deleted (ON DELETE CASCADE).
- DELETE grant allows cleaning up old history later.
*/

CREATE TABLE IF NOT EXISTS gps_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL REFERENCES gps_devices(id) ON DELETE CASCADE,
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  speed_kmh double precision,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gps_positions_device_time ON gps_positions (device_id, recorded_at DESC);

ALTER TABLE gps_positions ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON gps_positions TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view gps positions" ON gps_positions;
CREATE POLICY "Anyone can view gps positions" ON gps_positions
FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can insert gps positions" ON gps_positions;
CREATE POLICY "Anyone can insert gps positions" ON gps_positions
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete gps positions" ON gps_positions;
CREATE POLICY "Anyone can delete gps positions" ON gps_positions
FOR DELETE
TO anon, authenticated
USING (true);
