import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { WEEKDAYS } from '../../../services/transportService';
import {
  createSchedule,
  updateSchedule,
  getFieldErrors
} from '../../../services/transportAdminService';

const toDateInput = (value) => (value ? String(value).slice(0, 10) : '');

// Add a schedule to a route (schedule = null) or edit an existing schedule.
export default function ScheduleFormModal({ route, schedule = null, onClose, onSaved }) {
  const isEdit = Boolean(schedule);

  const [form, setForm] = useState({
    departureLocation: schedule?.departureLocation || route.departureLocation,
    destination: schedule?.destination || route.arrivalLocation,
    departureTime: schedule?.departureTime || '',
    arrivalTime: schedule?.arrivalTime || '',
    operatingDays: schedule?.operatingDays || [],
    status: schedule?.status || 'active',
    effectiveFrom: toDateInput(schedule?.effectiveFrom),
    effectiveUntil: toDateInput(schedule?.effectiveUntil),
    notes: schedule?.notes || ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const toggleDay = (dayId) => {
    const days = form.operatingDays.includes(dayId)
      ? form.operatingDays.filter((id) => id !== dayId)
      : [...form.operatingDays, dayId];
    setField('operatingDays', days);
  };

  const validate = () => {
    const next = {};
    if (!form.departureLocation.trim()) next.departureLocation = 'Departure location is required.';
    if (!form.destination.trim()) next.destination = 'Destination is required.';
    if (!form.departureTime) next.departureTime = 'Departure time is required.';
    if (form.operatingDays.length === 0) next.operatingDays = 'Select at least one operating day.';
    if (form.effectiveFrom && form.effectiveUntil && form.effectiveUntil < form.effectiveFrom) {
      next.effectiveUntil = 'End date cannot be before the start date.';
    }
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      departureLocation: form.departureLocation.trim(),
      destination: form.destination.trim(),
      departureTime: form.departureTime,
      arrivalTime: form.arrivalTime,
      operatingDays: form.operatingDays,
      status: form.status,
      effectiveFrom: form.effectiveFrom,
      effectiveUntil: form.effectiveUntil,
      notes: form.notes.trim()
    };
    if (!isEdit) payload.route = route._id;

    try {
      setSaving(true);
      const response = isEdit
        ? await updateSchedule(schedule._id, payload)
        : await createSchedule(payload);
      toast.success(response.message || 'Schedule saved.');
      onSaved();
      onClose();
    } catch (error) {
      setErrors(getFieldErrors(error));
      toast.error(error.message || 'Could not save the schedule.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Edit Schedule' : 'Add Schedule'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-xs text-slate-500">
          Route: <strong>{route.name}</strong>
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Departure Location" htmlFor="sch-from" required error={errors.departureLocation}>
            <input
              id="sch-from"
              value={form.departureLocation}
              onChange={(e) => setField('departureLocation', e.target.value)}
              className={cls('departureLocation')}
            />
          </FormField>

          <FormField label="Destination" htmlFor="sch-to" required error={errors.destination}>
            <input
              id="sch-to"
              value={form.destination}
              onChange={(e) => setField('destination', e.target.value)}
              className={cls('destination')}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Departure Time" htmlFor="sch-dep" required error={errors.departureTime}>
            <input
              id="sch-dep"
              type="time"
              value={form.departureTime}
              onChange={(e) => setField('departureTime', e.target.value)}
              className={cls('departureTime')}
            />
          </FormField>

          <FormField label="Arrival Time (optional)" htmlFor="sch-arr" error={errors.arrivalTime}>
            <input
              id="sch-arr"
              type="time"
              value={form.arrivalTime}
              onChange={(e) => setField('arrivalTime', e.target.value)}
              className={cls('arrivalTime')}
            />
          </FormField>
        </div>

        <FormField label="Operating Days" required error={errors.operatingDays}>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((day) => {
              const selected = form.operatingDays.includes(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => toggleDay(day.id)}
                  title={day.label}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    selected
                      ? 'bg-[#2563EB] border-[#2563EB] text-white'
                      : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {day.short}
                </button>
              );
            })}
          </div>
          <div className="flex gap-3 mt-2 text-xs">
            <button
              type="button"
              onClick={() => setField('operatingDays', WEEKDAYS.map((day) => day.id))}
              className="text-[#2563EB] hover:underline cursor-pointer"
            >
              Select all days
            </button>
            <button
              type="button"
              onClick={() => setField('operatingDays', [])}
              className="text-slate-500 hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </FormField>

        <FormField label="Schedule Status" htmlFor="sch-status" error={errors.status}>
          <select
            id="sch-status"
            value={form.status}
            onChange={(e) => setField('status', e.target.value)}
            className={cls('status')}
          >
            <option value="active">Active</option>
            <option value="seasonal">Seasonal</option>
            <option value="suspended">Suspended</option>
          </select>
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Effective From (optional)" htmlFor="sch-from-date" error={errors.effectiveFrom}>
            <input
              id="sch-from-date"
              type="date"
              value={form.effectiveFrom}
              onChange={(e) => setField('effectiveFrom', e.target.value)}
              className={cls('effectiveFrom')}
            />
          </FormField>

          <FormField label="Effective Until (optional)" htmlFor="sch-until-date" error={errors.effectiveUntil}>
            <input
              id="sch-until-date"
              type="date"
              value={form.effectiveUntil}
              onChange={(e) => setField('effectiveUntil', e.target.value)}
              className={cls('effectiveUntil')}
            />
          </FormField>
        </div>

        <FormField label="Notes (optional)" htmlFor="sch-notes" error={errors.notes}>
          <textarea
            id="sch-notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setField('notes', e.target.value)}
            className={cls('notes')}
            placeholder="e.g. Not available on public holidays"
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Schedule' : 'Add Schedule'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}