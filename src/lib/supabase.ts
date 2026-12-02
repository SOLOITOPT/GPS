import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface GpsDevice {
  id: string;
  imei: string;
  vehicle_name: string;
  brand: string | null;
  model: string | null;
  sim_number: string | null;
  status: 'active' | 'maintenance' | 'inactive';
  installed_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface GpsPosition {
  id: string;
  device_id: string;
  latitude: number;
  longitude: number;
  speed_kmh: number | null;
  recorded_at: string;
}
