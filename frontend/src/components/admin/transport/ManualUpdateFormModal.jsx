import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Button from '../../common/Button';
import FormField, { inputClass, inputErrorClass } from './FormField';
import { MANUAL_STATUS_LABELS } from '../../../services/trackingService';
import { correctManualUpdate, createManualUpdate } from '../../../services/trackingAdminService';

const STOP_REQUIRED = ['reached_stop', 'at_stop', 'approaching_stop'];
const STOP_OPTIONAL = ['departed', 'delayed', 'completed'];

// "2026-12-14T10:00:00Z" -> "2026-12-14T16:00" (the value a datetime-local box needs, in the admin's own time)
function toLocalInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Create a manual status update (update = null) or correct an existing one.
//   sequence = the stops of the vehicle's route (start, stops, end)
export default function ManualUpdateFormModal({ vehicle, sequence, update = null, onClose, onSaved }) {
  const isEdit = Boolean(update);

  const [form, setForm] = useState({
    status: update?.status || 'at_stop',
    stop: update?.stopKey || '',
    delayMinutes: update?.delayMinutes ?? '',
    recordedAt: update ? toLocalInput(update.recordedAt) : '',
    note: update?.note || ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const showStop = STOP_REQUIRED.includes(form.status) || STOP_OPTIONAL.includes(form.status);
  const stopRequired = STOP_REQUIRED.includes(form.status);

  const validate = () => {
    const next = {};
    if (stopRequired && !form.stop) next.stop = 'Choose the stop for this status.';
    if (form.status === 'delayed' && form.delayMinutes !== '') {
      const minutes = Number(form.delayMinutes);
      if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) {
        next.delayMinutes = 'Enter whole minutes between 0 and 1440.';
      }
    }
    if (form.recordedAt && new Date(form.recordedAt).getTime() > Date.now() + 60000) {
      next.recordedAt = 'The time cannot be in the future.';
    }
    if (form.note.length > 300) next.note = 'The note cannot exceed 300 characters.';
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const payload = {
      status: form.status,
      stop: showStop ? form.stop : '',
      delayMinutes: form.status === 'delayed' && form.delayMinutes !== '' ? Number(form.delayMinutes) : '',
      note: form.note.trim()
    };
    if (form.recordedAt) payload.recordedAt = new Date(form.recordedAt).toISOString();

    try {
      setSaving(true);
      const response = isEdit
        ? await correctManualUpdate(update._id, payload)
        : await createManualUpdate({ ...payload, vehicle: vehicle._id });
      toast.success(response.message || 'Saved.');
      onSaved();
      onClose();
    } catch (error) {
      const fieldErrors = {};
      (error.errors || []).forEach((item) => {
        const key = String(item.field || '').split('.').pop();
        if (key && !fieldErrors[key]) fieldErrors[key] = item.message;
      });
      setErrors(fieldErrors);
      toast.error(error.message || 'Could not save the update.');
    } finally {
      setSaving(false);
    }
  };

  const cls = (name) => `${inputClass} ${errors[name] ? inputErrorClass : ''}`;

  return (
    <Modal isOpen onClose={onClose} title={isEdit ? 'Correct Manual Update' : 'New Manual Status Update'}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="text-xs text-blue-900 bg-blue-50 border border-blue-200 rounded-lg p-3">
          Vehicle <strong>{vehicle.vehicleCode}</strong>. Visitors will see this as a{' '}
          <strong>manually reported update by an admin</strong>, not as GPS. Enter only what you have checked.
        </p>

        <FormField label="Status" htmlFor="mu-status" required error={errors.status}>
          <select
            id="mu-status"
            value={form.status}
            onChange={(e) => setField('status', e.target.value)}
            className={cls('status')}
          >
            {Object.entries(MANUAL_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </FormField>

        {showStop && (
          <FormField
            label={form.status === 'approaching_stop' ? 'Stop it is approaching' : 'Stop'}
            htmlFor="mu-stop"
            required={stopRequired}
            error={errors.stop}
            hint={stopRequired ? undefined : 'Optional.'}
          >
            <select id="mu-stop" value={form.stop} onChange={(e) => setField('stop', e.target.value)} className={cls('stop')}>
              <option value="">{stopRequired ? 'Select a stop' : 'No stop'}</option>
              {sequence.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  {entry.position}. {entry.name}
                </option>
              ))}
            </select>
          </FormField>
        )}

        {form.status === 'delayed' && (
          <FormField label="Delay (minutes)" htmlFor="mu-delay" error={errors.delayMinutes} hint="Optional. About how late is the vehicle?">
            <input
              id="mu-delay"
              type="number"
              min="0"
              max="1440"
              value={form.delayMinutes}
              onChange={(e) => setField('delayMinutes', e.target.value)}
              className={cls('delayMinutes')}
            />
          </FormField>
        )}

        <FormField
          label="When did this happen?"
          htmlFor="mu-time"
          error={errors.recordedAt}
          hint="Leave empty for the current time. It can be up to 24 hours ago."
        >
          <input
            id="mu-time"
            type="datetime-local"
            value={form.recordedAt}
            onChange={(e) => setField('recordedAt', e.target.value)}
            className={cls('recordedAt')}
          />
        </FormField>

        <FormField label="Note (optional)" htmlFor="mu-note" error={errors.note}>
          <textarea
            id="mu-note"
            rows={2}
            maxLength={300}
            value={form.note}
            onChange={(e) => setField('note', e.target.value)}
            className={cls('note')}
            placeholder="Visible to the public"
          />
        </FormField>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : isEdit ? 'Save Correction' : 'Record Update'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}