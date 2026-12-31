import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { registerVehicle, updateVehicle } from '../../../services/trackingAdminService';
import { TYPE_LABELS } from '../../../services/transportService';

// Register a new vehicle (vehicle = null) or edit one.
// Render only when it should be open, so the form starts fresh every time.
export default function VehicleFormModal({ vehicle = null, routes, onClose, onSaved }) {
  const isEdit = Boolean(vehicle);

  const [form, setForm] = useState({
    vehicleCode: vehicle?.vehicleCode || '',
    registrationNumber: vehicle?.registrationNumber || '',
    route: vehicle?.route || '',
    trackingEnabled: vehicle ? vehicle.trackingEnabled : true,
    generateKey: true
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.vehicleCode.trim()) next.vehicleCode = 'Vehicle code is required (for example Bus-102).';
    if (!form.route) next.route = 'Choose the route of this vehicle.';
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    try {
      setSaving(true);
      if (isEdit) {
        const response = await updateVehicle(vehicle._id, {
          vehicleCode: form.vehicleCode.trim(),
          registrationNumber: form.registrationNumber.trim(),
          route: form.route
        });
        toast.success(response.message || 'Vehicle updated.');
        onSaved({ deviceKey: null });
      } else {
        const response = await registerVehicle({
          vehicleCode: form.vehicleCode.trim(),
          registrationNumber: form.registrationNumber.trim(),
          route: form.route,
          trackingEnabled: form.trackingEnabled,
          generateKey: form.generateKey
        });
        toast.success(response.message || 'Vehicle registered.');
        onSaved({ deviceKey: response.data.deviceKey, vehicle: response.data.vehicle });
      }
      onClose();
    } catch (error) {
      const fieldErrors = {};
      (error.errors || []).forEach((item) => {
        const key = String(item.field || '').split('.').pop();
        if (key && !fieldErrors[key]) fieldErrors[key] = item.message;
      });
      setErrors(fieldErrors);
      toast.error(error.message || 'Could not save the vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Vehicle' : 'Register Vehicle'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Vehicle Code" htmlFor="veh-code" required error={errors.vehicleCode} hint="A short name, for example Bus-102.">
            <input
              id="veh-code"
              value={form.vehicleCode}
              onChange={(e) => setField('vehicleCode', e.target.value)}
              className={cls('vehicleCode')}
            />
          </FormField>

          <FormField label="Registration Number" htmlFor="veh-reg" error={errors.registrationNumber} hint="Optional.">
            <input
              id="veh-reg"
              value={form.registrationNumber}
              onChange={(e) => setField('registrationNumber', e.target.value)}
              className={cls('registrationNumber')}
            />
          </FormField>
        </div>

        <FormField label="Route" htmlFor="veh-route" required error={errors.route}>
          <select
            id="veh-route"
            value={form.route}
            onChange={(e) => setField('route', e.target.value)}
            className={cls('route')}
          >
            <option value="">Select a route</option>
            {routes.map((route) => (
              <option key={route._id} value={route._id}>
                {TYPE_LABELS[route.transportType]}: {route.name}
                {!route.isActive ? ' (inactive)' : ''}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-400 mt-1">The vehicle type (Bus, Train or Launch) follows the route.</p>
        </FormField>

        {!isEdit && (
          <>
            <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.generateKey}
                onChange={(e) => setField('generateKey', e.target.checked)}
                className="w-4 h-4 mt-0.5"
              />
              <span>
                Create a GPS device key now
                <span className="block text-xs text-slate-500">
                  Needed only if a GPS device will send positions. You can also create it later. The key is shown once.
                </span>
              </span>
            </label>

            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.trackingEnabled}
                onChange={(e) => setField('trackingEnabled', e.target.checked)}
                className="w-4 h-4"
              />
              GPS tracking is on for this vehicle
            </label>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Register Vehicle'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}