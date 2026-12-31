import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { PASSENGER_CATEGORY_LABELS } from '../../../services/transportService';
import { createFare, updateFare, getFieldErrors } from '../../../services/transportAdminService';

// Add a fare between two stops of a route (fare = null) or edit an existing fare.
// "stops" must be the route's stops, already sorted by order.
export default function FareFormModal({ route, stops, fare = null, onClose, onSaved }) {
  const isEdit = Boolean(fare);

  const [form, setForm] = useState({
    fromStop: fare?.fromStop?._id || '',
    toStop: fare?.toStop?._id || '',
    fare: fare?.fare ?? '',
    passengerCategory: fare?.passengerCategory || 'general',
    notes: fare?.notes || ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (!form.fromStop) next.fromStop = 'Select the starting stop.';
    if (!form.toStop) next.toStop = 'Select the destination stop.';
    if (form.fromStop && form.toStop && form.fromStop === form.toStop) {
      next.toStop = 'Starting stop and destination stop must be different.';
    }
    const amount = Number(form.fare);
    if (form.fare === '' || Number.isNaN(amount)) {
      next.fare = 'Fare amount is required.';
    } else if (amount < 0) {
      next.fare = 'Fare cannot be negative.';
    } else if (amount > 100000) {
      next.fare = 'Fare is too large.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      fromStop: form.fromStop,
      toStop: form.toStop,
      fare: Number(form.fare),
      passengerCategory: form.passengerCategory,
      notes: form.notes.trim()
    };
    if (!isEdit) payload.route = route._id;

    try {
      setSaving(true);
      const response = isEdit ? await updateFare(fare._id, payload) : await createFare(payload);
      toast.success(response.message || 'Fare saved.');
      onSaved();
      onClose();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(error.message || 'Could not save the fare.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Fare' : 'Add Fare'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-xs text-slate-500">
          Route: <strong>{route.name}</strong>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="From Stop" htmlFor="fare-from" required error={errors.fromStop}>
            <select
              id="fare-from"
              value={form.fromStop}
              onChange={(e) => setField('fromStop', e.target.value)}
              className={cls('fromStop')}
            >
              <option value="">Select stop</option>
              {stops.map((stop) => (
                <option key={stop._id} value={stop._id}>
                  {stop.order}. {stop.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="To Stop" htmlFor="fare-to" required error={errors.toStop}>
            <select
              id="fare-to"
              value={form.toStop}
              onChange={(e) => setField('toStop', e.target.value)}
              className={cls('toStop')}
            >
              <option value="">Select stop</option>
              {stops.map((stop) => (
                <option key={stop._id} value={stop._id}>
                  {stop.order}. {stop.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Fare (BDT)" htmlFor="fare-amount" required error={errors.fare}>
            <input
              id="fare-amount"
              type="number"
              min="0"
              step="any"
              value={form.fare}
              onChange={(e) => setField('fare', e.target.value)}
              className={cls('fare')}
              placeholder="e.g. 50"
            />
          </FormField>

          <FormField label="Passenger Category" htmlFor="fare-category" error={errors.passengerCategory}>
            <select
              id="fare-category"
              value={form.passengerCategory}
              onChange={(e) => setField('passengerCategory', e.target.value)}
              className={cls('passengerCategory')}
            >
              {Object.entries(PASSENGER_CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Notes (optional)" htmlFor="fare-notes" error={errors.notes}>
          <input
            id="fare-notes"
            value={form.notes}
            onChange={(e) => setField('notes', e.target.value)}
            className={cls('notes')}
            placeholder="e.g. AC bus fare"
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Fare' : 'Add Fare'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}