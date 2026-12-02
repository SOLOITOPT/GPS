import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { divIcon } from 'leaflet';
import { Navigation } from 'lucide-react';
import type { GpsDevice, GpsPosition } from '@/lib/supabase';
import { formatAge, formatFixTime } from '@/lib/map';

interface Props {
  devices: GpsDevice[];
  positions: Map<string, GpsPosition>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  loading: boolean;
}

function deviceIcon(stale: boolean) {
  return divIcon({
    className: '',
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    html: `<span style="display:block;width:20px;height:20px;border-radius:50%;background:${
      stale ? '#64748b' : '#0f766e'
    };border:3px solid white;box-shadow:0 1px 6px rgba(0,0,0,.45);box-sizing:border-box"></span>`,
  });
}

function Recenter({ target }: { target: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 14), { duration: 0.8 });
  }, [target, map]);
  return null;
}

export default function DeviceMap({ devices, positions, selectedId, onSelect, loading }: Props) {
  const [center] = useState<[number, number]>([28.2, 2.6]);
  const [zoom] = useState(5.5);

  const withPositions = useMemo(
    () =>
      devices
        .map((d) => ({ device: d, position: positions.get(d.id) ?? null }))
        .filter((x) => x.position !== null),
    [devices, positions]
  );

  const target = useMemo(() => {
    if (!selectedId) return null;
    const found = withPositions.find((x) => x.device.id === selectedId);
    return found ? { lat: found.position!.latitude, lng: found.position!.longitude } : null;
  }, [selectedId, withPositions]);

  const isStale = (p: GpsPosition) => Date.now() - new Date(p.recorded_at).getTime() > 60 * 60 * 1000;

  return (
    <div className="relative h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom className="h-full w-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
        {withPositions.map(({ device, position }) => (
          <Marker
            key={device.id}
            position={[position!.latitude, position!.longitude]}
            icon={deviceIcon(isStale(position!))}
            eventHandlers={{ click: () => onSelect(device.id) }}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold text-slate-900">{device.vehicle_name}</p>
                <p className="font-mono text-xs text-slate-500">{device.imei}</p>
                {position!.speed_kmh !== null && (
                  <p className="mt-1 text-slate-700">{Math.round(position!.speed_kmh)} km/h</p>
                )}
                <p className="text-xs text-slate-500">{formatFixTime(position!.recorded_at)}</p>
              </div>
            </Popup>
          </Marker>
        ))}
        <Recenter target={target} />
      </MapContainer>

      {loading && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-white/70 text-sm text-slate-600">
          Chargement de la carte…
        </div>
      )}

      {!loading && withPositions.length === 0 && (
        <div className="absolute inset-x-0 top-4 z-[1000] mx-auto w-fit rounded-full bg-slate-900/85 px-4 py-2 text-sm text-white shadow-lg">
          Aucune position reçue pour le moment.
        </div>
      )}

      {withPositions.length > 0 && (
        <div className="absolute bottom-4 left-4 z-[1000] rounded-lg bg-white/95 px-3 py-2 text-xs text-slate-600 shadow-md ring-1 ring-slate-200">
          {withPositions.length} appareil{withPositions.length > 1 ? 's' : ''} localisé
          {withPositions.length > 1 ? 's' : ''} · grisé = signal ancien (&gt; 1 h)
        </div>
      )}

      {selectedId && (
        <button
          onClick={() => onSelect(selectedId)}
          className="absolute bottom-4 right-4 z-[1000] inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium text-white shadow-md transition hover:bg-teal-800"
        >
          <Navigation className="h-3.5 w-3.5" />
          Recentrer
        </button>
      )}
    </div>
  );
}
