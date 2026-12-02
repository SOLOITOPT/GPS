import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export { L };

export const mapTileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const mapTileAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export function formatAge(recordedAt: string): string {
  const seconds = Math.floor((Date.now() - new Date(recordedAt).getTime()) / 1000);
  if (seconds < 60) return "à l'instant";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  return new Date(recordedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatFixTime(recordedAt: string): string {
  return new Date(recordedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' });
}

export type { GpsDevice, GpsPosition } from './supabase';
