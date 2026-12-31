// FILE: frontend/src/components/civic/ReportForm.jsx (NEW)
import ImageUpload from '../common/ImageUpload';
import { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import { createReport, updateMyReport } from '../../services/civicService';
import { REPORT_CATEGORIES, errorText } from '../../utils/civicLabels';

const inputClass = 'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white';

export default function ReportForm({ report, onSaved }) {
  const [form, setForm] = useState({
    title: report?.title || '',
    description: report?.description || '',
    category: report?.category || 'road_damage',
    area: report?.area || '',
    image: report?.images?.[0] || '',
    location: report?.location || { latitude: null, longitude: null }
  });
  const [saving, setSaving] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error('Location is not supported on this device.');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setForm((f) => ({ ...f, location: { latitude: coords.latitude, longitude: coords.longitude } })),
      () => toast.error('Could not get your location.')
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const { image, ...rest } = form;
    const body = { ...rest, images: image.trim() ? [image.trim()] : [] };
    try {
      if (report) await updateMyReport(report._id, body);
      else await createReport(body);
      toast.success(report ? 'Report updated.' : 'Report submitted.');
      onSaved();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <input aria-label="Title" placeholder="Title" required minLength={5} maxLength={160} className={inputClass} {...bind('title')} />
      <select aria-label="Category" className={inputClass} {...bind('category')}>
        {Object.entries(REPORT_CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <input aria-label="Area" placeholder="Area or location" required minLength={2} maxLength={120} className={inputClass} {...bind('area')} />
      <textarea aria-label="Description" placeholder="Describe the problem" required minLength={10} maxLength={3000} rows={4}
        className={inputClass} {...bind('description')} />
      <input aria-label="Image link" type="url" placeholder="Image link (https, optional)" className={inputClass} {...bind('image')} />
      <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
      <div className="flex items-center gap-3 text-xs text-slate-600">
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>Add my location</Button>
        {form.location.latitude != null && <span>Location added (shown publicly)</span>}
      </div>
      <Button type="submit" disabled={saving}>{saving ? 'Saving...' : report ? 'Save changes' : 'Submit report'}</Button>
    </form>
  );
}