import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { createStop, updateStop, getFieldErrors } from '../../../services/transportAdminService';

// Add a stop to a route (stop = null) or edit an existing stop.
export default function StopFormModal({ route, stop = null, nextOrder = 1, onClose, onSaved }) {
  const isEdit = Boolean(stop);

  const [form, setForm] = useState({
    name: stop?.name || '',
    order: stop?.order ?? nextOrder,
    area: stop?.area || '',
    address: stop?.address || '',
    latitude: stop?.location?.latitude ?? '',
    longitude: stop?.location?.longitude ?? ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Stop name is required.';

    const order = Number(form.order);
    if (form.order === '' || !Number.isInteger(order) || order < 1) {
      next.order = 'Order must be a whole number starting from 1.';
    }

    const hasLat = form.latitude !== '';
    const hasLng = form.longitude !== '';
    if (hasLat !== hasLng) {
      next.latitude = 'Enter both latitude and longitude, or leave both empty.';
    }
    if (hasLat && (Number.isNaN(Number(form.latitude)) || Math.abs(Number(form.latitude)) > 90)) {
      next.latitude = 'Latitude must be between -90 and 90.';
    }
    if (hasLng && (Number.isNaN(Number(form.longitude)) || Math.abs(Number(form.longitude)) > 180)) {
      next.longitude = 'Longitude must be between -180 and 180.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      name: form.name.trim(),
      order: Number(form.order),
      area: form.area.trim(),
      address: form.address.trim(),
      location: {
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude)
      }
    };
    if (!isEdit) payload.route = route._id;

    try {
      setSaving(true);
      const response = isEdit ? await updateStop(stop._id, payload) : await createStop(payload);
      toast.success(response.message || 'Stop saved.');
      onSaved();
      onClose();
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      if (error.status === 409) fieldErrors.order = error.message;
      setErrors(fieldErrors);
      toast.error(error.message || 'Could not save the stop.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Stop' : 'Add Stop'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-xs text-slate-500">
          Route: <strong>{route.name}</strong>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Stop Name" htmlFor="stop-name" required error={errors.name} className="sm:col-span-2">
            <input
              id="stop-name"
              value={form.name}
              onChange={(e) => setField('name', e.target.value)}
              className={cls('name')}
              placeholder="e.g. Chashara"
            />
          </FormField>

          <FormField label="Stop Order" htmlFor="stop-order" required error={errors.order}>
            <input
              id="stop-order"
              type="number"
              min="1"
              value={form.order}
              onChange={(e) => setField('order', e.target.value)}
              className={cls('order')}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Area" htmlFor="stop-area" error={errors.area}>
            <input
              id="stop-area"
              value={form.area}
              onChange={(e) => setField('area', e.target.value)}
              className={cls('area')}
              placeholder="e.g. Narayanganj Sadar"
            />
          </FormField>

          <FormField label="Address / Landmark" htmlFor="stop-address" error={errors.address}>
            <input
              id="stop-address"
              value={form.address}
              onChange={(e) => setField('address', e.target.value)}
              className={cls('address')}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Latitude (optional)" htmlFor="stop-lat" error={errors.latitude}>
            <input
              id="stop-lat"
              type="number"
              step="any"
              value={form.latitude}
              onChange={(e) => setField('latitude', e.target.value)}
              className={cls('latitude')}
              placeholder="23.6238"
            />
          </FormField>

          <FormField label="Longitude (optional)" htmlFor="stop-lng" error={errors.longitude}>
            <input
              id="stop-lng"
              type="number"
              step="any"
              value={form.longitude}
              onChange={(e) => setField('longitude', e.target.value)}
              className={cls('longitude')}
              placeholder="90.4998"
            />
          </FormField>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Stop' : 'Add Stop'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}