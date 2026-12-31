import ImageUpload from '../../common/ImageUpload';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { createRoute, updateRoute, getFieldErrors } from '../../../services/transportAdminService';

// Add a new route (route = null) or edit an existing one.
// Render this component only when it should be open, so the form starts fresh each time.
export default function RouteFormModal({ route = null, onClose, onSaved }) {
  const isEdit = Boolean(route);

  const [form, setForm] = useState({
    transportType: route?.transportType || 'bus',
    name: route?.name || '',
    departureLocation: route?.departureLocation || '',
    arrivalLocation: route?.arrivalLocation || '',
    operator: route?.operator || '',
    estimatedDurationMinutes: route?.estimatedDurationMinutes ?? '',
    routeDescription: route?.routeDescription || '',
    image: route?.image || '',
    dataStatus: route?.dataStatus || 'unverified',
    isActive: route ? route.isActive : true
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Route name is required.';
    if (!form.departureLocation.trim()) next.departureLocation = 'Starting location is required.';
    if (!form.arrivalLocation.trim()) next.arrivalLocation = 'Destination is required.';
    if (
      form.departureLocation.trim() &&
      form.departureLocation.trim().toLowerCase() === form.arrivalLocation.trim().toLowerCase()
    ) {
      next.arrivalLocation = 'Starting location and destination cannot be the same.';
    }
    if (form.estimatedDurationMinutes !== '') {
      const minutes = Number(form.estimatedDurationMinutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 2880) {
        next.estimatedDurationMinutes = 'Enter whole minutes between 1 and 2880.';
      }
    }
    if (form.image.trim() && !/^https?:\/\/\S+$/i.test(form.image.trim())) {
      next.image = 'Image must be a full link starting with http:// or https://';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      transportType: form.transportType,
      name: form.name.trim(),
      departureLocation: form.departureLocation.trim(),
      arrivalLocation: form.arrivalLocation.trim(),
      operator: form.operator.trim(),
      estimatedDurationMinutes:
        form.estimatedDurationMinutes === '' ? null : Number(form.estimatedDurationMinutes),
      routeDescription: form.routeDescription.trim(),
      image: form.image.trim(),
      dataStatus: form.dataStatus,
      isActive: form.isActive
    };

    try {
      setSaving(true);
      const response = isEdit ? await updateRoute(route._id, payload) : await createRoute(payload);
      toast.success(response.message || (isEdit ? 'Route updated.' : 'Route created.'));
      onSaved();
      onClose();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(error.message || 'Could not save the route.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Route' : 'Add New Route'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Transport Type" htmlFor="route-type" required error={errors.transportType}>
            <select
              id="route-type"
              value={form.transportType}
              onChange={(e) => setField('transportType', e.target.value)}
              className={cls('transportType')}
            >
              <option value="bus">Bus</option>
              <option value="train">Train</option>
              <option value="launch">Launch</option>
            </select>
          </FormField>

          <FormField label="Operator / Company" htmlFor="route-operator" error={errors.operator}>
            <input
              id="route-operator"
              value={form.operator}
              onChange={(e) => setField('operator', e.target.value)}
              className={cls('operator')}
              placeholder="e.g. Bangladesh Railway"
            />
          </FormField>
        </div>

        <FormField label="Route Name" htmlFor="route-name" required error={errors.name}>
          <input
            id="route-name"
            value={form.name}
            onChange={(e) => setField('name', e.target.value)}
            className={cls('name')}
            placeholder="e.g. Narayanganj to Dhaka"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Starting Location" htmlFor="route-from" required error={errors.departureLocation}>
            <input
              id="route-from"
              value={form.departureLocation}
              onChange={(e) => setField('departureLocation', e.target.value)}
              className={cls('departureLocation')}
              placeholder="e.g. Narayanganj"
            />
          </FormField>

          <FormField label="Destination" htmlFor="route-to" required error={errors.arrivalLocation}>
            <input
              id="route-to"
              value={form.arrivalLocation}
              onChange={(e) => setField('arrivalLocation', e.target.value)}
              className={cls('arrivalLocation')}
              placeholder="e.g. Gulistan, Dhaka"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            label="Estimated Journey (minutes)"
            htmlFor="route-duration"
            error={errors.estimatedDurationMinutes}
            hint="Optional. Example: 90 for 1h 30m."
          >
            <input
              id="route-duration"
              type="number"
              min="1"
              max="2880"
              value={form.estimatedDurationMinutes}
              onChange={(e) => setField('estimatedDurationMinutes', e.target.value)}
              className={cls('estimatedDurationMinutes')}
            />
          </FormField>

          <FormField
            label="Data Status"
            htmlFor="route-data-status"
            error={errors.dataStatus}
            hint="Shown to users. Use Verified only after you checked the information."
          >
            <select
              id="route-data-status"
              value={form.dataStatus}
              onChange={(e) => setField('dataStatus', e.target.value)}
              className={cls('dataStatus')}
            >
              <option value="unverified">Unverified</option>
              <option value="estimated">Estimated</option>
              <option value="verified">Verified</option>
            </select>
          </FormField>
        </div>

        <FormField label="Route Description" htmlFor="route-description" error={errors.routeDescription}>
          <textarea
            id="route-description"
            rows={3}
            value={form.routeDescription}
            onChange={(e) => setField('routeDescription', e.target.value)}
            className={cls('routeDescription')}
            placeholder="Optional notes about this route"
          />
        </FormField>

        <FormField
          label="Route Image Link"
          htmlFor="route-image"
          error={errors.image}
          hint="Optional. A full http/https image link."
        >
          <input
            id="route-image"
            value={form.image}
            onChange={(e) => setField('image', e.target.value)}
            className={cls('image')}
            placeholder="https://..."
          />
          <ImageUpload onUploaded={(url) => setField('image', url)} />
        </FormField>

        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(e) => setField('isActive', e.target.checked)}
            className="w-4 h-4"
          />
          Route is active (visible to the public)
        </label>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Route'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}