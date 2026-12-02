import { useEffect, useMemo, useState } from 'react';
import {
  Satellite,
  Plus,
  Search,
  Loader2,
  Pencil,
  Trash2,
  MapPin,
  Wrench,
  PowerOff,
  Inbox,
  AlertTriangle,
  Smartphone,
  Car,
  Radio,
  Table2,
} from 'lucide-react';
import { supabase, type GpsDevice, type GpsPosition } from '@/lib/supabase';
import { formatAge } from '@/lib/map';
import AddDeviceModal from '@/components/AddDeviceModal';
import DeviceMap from '@/components/DeviceMap';

const statusConfig: Record<GpsDevice['status'], { label: string; classes: string; icon: typeof MapPin }> = {
  active: {
    label: 'Actif',
    classes: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    icon: MapPin,
  },
  maintenance: {
    label: 'En maintenance',
    classes: 'bg-amber-50 text-amber-700 ring-amber-200',
    icon: Wrench,
  },
  inactive: {
    label: 'Inactif',
    classes: 'bg-slate-100 text-slate-600 ring-slate-200',
    icon: PowerOff,
  },
};

type View = 'map' | 'table';

export default function App() {
  const [devices, setDevices] = useState<GpsDevice[]>([]);
  const [positions, setPositions] = useState<Map<string, GpsPosition>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState<View>('map');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GpsDevice | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDevices = async () => {
    setLoading(true);
    setLoadError(null);
    const [devicesRes, positionsRes] = await Promise.all([
      supabase.from('gps_devices').select('*').order('created_at', { ascending: false }),
      supabase
        .from('gps_positions')
        .select('id, device_id, latitude, longitude, speed_kmh, recorded_at')
        .order('recorded_at', { ascending: false }),
    ]);

    if (devicesRes.error) {
      setLoadError('Impossible de charger les appareils. Vérifiez la connexion à la base de données.');
      setDevices([]);
    } else {
      setDevices(devicesRes.data ?? []);
    }

    if (positionsRes.error) {
      setPositions(new Map());
    } else {
      const latest = new Map<string, GpsPosition>();
      for (const p of (positionsRes.data ?? []) as GpsPosition[]) {
        if (!latest.has(p.device_id)) latest.set(p.device_id, p);
      }
      setPositions(latest);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDevices();
    const channel = supabase
      .channel('gps_positions_live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'gps_positions' },
        (payload) => {
          const p = payload.new as GpsPosition;
          setPositions((prev) => {
            const existing = prev.get(p.device_id);
            if (existing && new Date(existing.recorded_at) >= new Date(p.recorded_at)) return prev;
            const next = new Map(prev);
            next.set(p.device_id, p);
            return next;
          });
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return devices;
    return devices.filter(
      (d) =>
        d.imei.includes(q) ||
        d.vehicle_name.toLowerCase().includes(q) ||
        (d.brand ?? '').toLowerCase().includes(q) ||
        (d.model ?? '').toLowerCase().includes(q) ||
        (d.sim_number ?? '').includes(q)
    );
  }, [devices, search]);

  const counts = useMemo(
    () => ({
      total: devices.length,
      active: devices.filter((d) => d.status === 'active').length,
      maintenance: devices.filter((d) => d.status === 'maintenance').length,
      inactive: devices.filter((d) => d.status === 'inactive').length,
      localized: positions.size,
    }),
    [devices, positions]
  );

  const handleDelete = async (device: GpsDevice) => {
    if (!confirm(`Supprimer l'appareil IMEI ${device.imei} (${device.vehicle_name}) ? Cette action est définitive.`))
      return;
    setDeletingId(device.id);
    const { error } = await supabase.from('gps_devices').delete().eq('id', device.id);
    setDeletingId(null);
    if (error) {
      alert("La suppression a échoué : " + error.message);
      return;
    }
    setDevices((ds) => ds.filter((d) => d.id !== device.id));
    setPositions((prev) => {
      const next = new Map(prev);
      next.delete(device.id);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600">
              <Satellite className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight text-white">Gestion des traceurs GPS</h1>
              <p className="text-sm text-slate-400">Flotte de véhicules de l'entreprise</p>
            </div>
          </div>
          <button
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-500"
          >
            <Plus className="h-4 w-4" />
            Ajouter un appareil
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {(
            [
              ['Total appareils', counts.total, Smartphone, 'text-slate-900'],
              ['Actifs', counts.active, MapPin, 'text-emerald-600'],
              ['En maintenance', counts.maintenance, Wrench, 'text-amber-600'],
              ['Inactifs', counts.inactive, PowerOff, 'text-slate-500'],
              ['Localisés', counts.localized, Radio, 'text-teal-600'],
            ] as const
          ).map(([label, value, Icon, color]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500">
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
              </div>
              <p className={`mt-1 text-2xl font-semibold ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher par IMEI, véhicule, marque, SIM…"
              className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 placeholder-slate-400 shadow-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
          <div className="flex rounded-xl border border-slate-300 bg-white p-1 shadow-sm">
            {(
              [
                ['map', 'Carte', MapPin],
                ['table', 'Tableau', Table2],
              ] as const
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition sm:flex-none ${
                  view === key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white py-20 text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Chargement…
          </div>
        ) : loadError ? (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-medium">Erreur de chargement</p>
              <p className="text-sm">{loadError}</p>
              <button
                onClick={loadDevices}
                className="mt-3 rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                Réessayer
              </button>
            </div>
          </div>
        ) : view === 'map' ? (
          <DeviceMap
            devices={devices}
            positions={positions}
            selectedId={selectedId}
            onSelect={setSelectedId}
            loading={false}
          />
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white py-20 text-center">
            <Inbox className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 font-medium text-slate-700">
              {devices.length === 0 ? 'Aucun appareil enregistré' : 'Aucun résultat pour cette recherche'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              {devices.length === 0
                ? 'Ajoutez votre premier traceur GPS en cliquant sur le bouton ci-dessus.'
                : 'Essayez un autre terme (IMEI, véhicule, marque…).'}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200">
              <thead className="bg-slate-50">
                <tr>
                  {['IMEI', 'Véhicule', 'Marque / Modèle', 'Carte SIM', 'Dernière position', 'Statut', ''].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((d) => {
                  const status = statusConfig[d.status] ?? statusConfig.inactive;
                  const StatusIcon = status.icon;
                  const pos = positions.get(d.id);
                  return (
                    <tr
                      key={d.id}
                      className="cursor-pointer transition hover:bg-slate-50"
                      onClick={() => {
                        setSelectedId(d.id);
                        setView('map');
                      }}
                    >
                      <td className="px-4 py-3.5 font-mono text-sm font-medium text-slate-900">{d.imei}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 text-sm text-slate-700">
                          <Car className="h-4 w-4 shrink-0 text-slate-400" />
                          {d.vehicle_name}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">
                        {d.brand || d.model ? [d.brand, d.model].filter(Boolean).join(' ') : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-slate-600">{d.sim_number || '—'}</td>
                      <td className="px-4 py-3.5 text-sm">
                        {pos ? (
                          <span className="text-slate-600">{formatAge(pos.recorded_at)}</span>
                        ) : (
                          <span className="text-slate-400">Jamais</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${status.classes}`}
                        >
                          <StatusIcon className="h-3 w-3" />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditing(d);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-teal-50 hover:text-teal-700"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(d);
                            }}
                            disabled={deletingId === d.id}
                            className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                            title="Supprimer"
                          >
                            {deletingId === d.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <AddDeviceModal
        open={modalOpen}
        device={editing}
        onClose={() => setModalOpen(false)}
        onSaved={loadDevices}
      />
    </div>
  );
}
