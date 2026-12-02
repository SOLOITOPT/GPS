import { useEffect, useState } from 'react';
import { X, Loader2, Save } from 'lucide-react';
import { supabase, type GpsDevice } from '@/lib/supabase';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  device: GpsDevice | null;
}

const emptyForm = {
  imei: '',
  vehicle_name: '',
  brand: '',
  model: '',
  sim_number: '',
  status: 'active' as GpsDevice['status'],
  installed_at: '',
  notes: '',
};

export default function AddDeviceModal({ open, onClose, onSaved, device }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      if (device) {
        setForm({
          imei: device.imei,
          vehicle_name: device.vehicle_name,
          brand: device.brand ?? '',
          model: device.model ?? '',
          sim_number: device.sim_number ?? '',
          status: device.status,
          installed_at: device.installed_at ?? '',
          notes: device.notes ?? '',
        });
      } else {
        setForm(emptyForm);
      }
    }
  }, [open, device]);

  if (!open) return null;

  const set = (key: keyof typeof emptyForm) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\d{15}$/.test(form.imei.trim())) {
      setError("L'IMEI doit contenir exactement 15 chiffres.");
      return;
    }
    if (!form.vehicle_name.trim()) {
      setError('Le véhicule est obligatoire.');
      return;
    }

    setSaving(true);
    const payload = {
      imei: form.imei.trim(),
      vehicle_name: form.vehicle_name.trim(),
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      sim_number: form.sim_number.trim() || null,
      status: form.status,
      installed_at: form.installed_at || null,
      notes: form.notes.trim() || null,
    };

    const { error: err } = device
      ? await supabase.from('gps_devices').update(payload).eq('id', device.id)
      : await supabase.from('gps_devices').insert(payload);
    setSaving(false);

    if (err) {
      if (err.code === '23505') {
        setError('Un appareil avec cet IMEI est déjà enregistré.');
      } else {
        setError("Erreur lors de l'enregistrement : " + err.message);
      }
      return;
    }
    onSaved();
    onClose();
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {device ? "Modifier l'appareil" : 'Ajouter un appareil GPS'}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              IMEI <span className="text-red-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.imei}
              onChange={set('imei')}
              placeholder="15 chiffres"
              inputMode="numeric"
              maxLength={15}
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Véhicule <span className="text-red-500">*</span>
            </label>
            <input
              className={inputClass}
              value={form.vehicle_name}
              onChange={set('vehicle_name')}
              placeholder="Ex : Renault Master - AB-123-CD"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Marque</label>
              <input
                className={inputClass}
                value={form.brand}
                onChange={set('brand')}
                placeholder="Ex : Teltonika"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Modèle</label>
              <input
                className={inputClass}
                value={form.model}
                onChange={set('model')}
                placeholder="Ex : FMB920"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">N° de carte SIM</label>
              <input
                className={inputClass}
                value={form.sim_number}
                onChange={set('sim_number')}
                placeholder="Ex : +33 6 12 34 56 78"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Date d'installation</label>
              <input type="date" className={inputClass} value={form.installed_at} onChange={set('installed_at')} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Statut</label>
            <select className={inputClass} value={form.status} onChange={set('status')}>
              <option value="active">Actif</option>
              <option value="maintenance">En maintenance</option>
              <option value="inactive">Inactif</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Notes</label>
            <textarea
              className={inputClass + ' min-h-[80px] resize-y'}
              value={form.notes}
              onChange={set('notes')}
              placeholder="Remarques sur l'appareil, l'installation…"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {device ? 'Enregistrer' : 'Ajouter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
