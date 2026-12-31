// FILE: frontend/src/components/admin/civic/CivicCrudPanel.jsx (NEW)
import ImageUpload from '../../common/ImageUpload';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../common/Button';
import Modal from '../../common/Modal';
import { adminList, adminCreate, adminUpdate, adminDelete } from '../../../services/civicService';
import { EVENT_CATEGORIES, EMERGENCY_CATEGORIES, CITY_CATEGORIES, formatDate, errorText } from '../../../utils/civicLabels';

// [field, label, type, required]
const TYPES = {
  events: {
    label: 'Events', categories: EVENT_CATEGORIES,
    fields: [['title', 'Title', 'text', true], ['description', 'Description', 'textarea', true], ['venue', 'Venue', 'text', true],
      ['area', 'Area'], ['startDate', 'Starts', 'datetime-local', true], ['endDate', 'Ends', 'datetime-local', true],
      ['organizer', 'Organizer'], ['contactInfo', 'Public contact'], ['image', 'Image link (https)', 'url']]
  },
  emergency: {
    label: 'Emergency', categories: EMERGENCY_CATEGORIES,
    fields: [['name', 'Name', 'text', true], ['phone', 'Phone', 'tel', true], ['altPhone', 'Alternative phone', 'tel'],
      ['address', 'Address'], ['area', 'Area'], ['services', 'Services', 'textarea'], ['openingHours', 'Opening hours (verified only)']]
  },
  city: {
    label: 'City Information', categories: CITY_CATEGORIES,
    fields: [['title', 'Title', 'text', true], ['description', 'Description', 'textarea', true], ['address', 'Address'],
      ['area', 'Area'], ['contactInfo', 'Contact'], ['image', 'Image link (https)', 'url']]
  }
};
const inputClass = 'w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white';

const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function RecordForm({ type, record, onSaved }) {
  const { fields, categories } = TYPES[type];
  const [form, setForm] = useState(() => ({
    ...Object.fromEntries(fields.map(([key, , kind]) => [
      key, kind === 'datetime-local' ? toLocalInput(record[key]) : record[key] || ''
    ])),
    ...(type === 'events' ? { image: record.images?.[0] || '' } : {}),
    category: record.category || Object.keys(categories)[0],
    latitude: record.location?.latitude ?? '',
    longitude: record.location?.longitude ?? '',
    is24x7: record.is24x7 || false
  }));
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e) => {
    e.preventDefault();
    const { latitude, longitude, is24x7, ...body } = form;
    const number = (v) => (v === '' ? null : Number(v));
    body.location = { latitude: number(latitude), longitude: number(longitude) };
    if (type === 'emergency') body.is24x7 = is24x7;
    if (type === 'events') {
      body.startDate = new Date(body.startDate).toISOString();
      body.endDate = new Date(body.endDate).toISOString();
      body.images = body.image ? [body.image] : [];
      delete body.image;
    }
    try {
      if (record._id) await adminUpdate(type, record._id, body);
      else await adminCreate(type, body);
      toast.success('Saved.');
      onSaved();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <select aria-label="Category" className={inputClass} value={form.category} onChange={(e) => set('category', e.target.value)}>
        {Object.entries(categories).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      {fields.map(([key, label, kind = 'text', required]) => {
        const Tag = kind === 'textarea' ? 'textarea' : 'input';
        return (
          <label key={key} className="block text-xs font-semibold text-slate-600">
            {label}
            <Tag type={kind === 'textarea' ? undefined : kind} required={required} className={inputClass}
              value={form[key]} onChange={(e) => set(key, e.target.value)} />
            {key === 'image' && <ImageUpload onUploaded={(url) => set(key, url)} />}
          </label>
        );
      })}
      <div className="flex gap-2">
        {['latitude', 'longitude'].map((key) => (
          <input key={key} type="number" step="any" aria-label={key} placeholder={`${key} (optional)`}
            className={inputClass} value={form[key]} onChange={(e) => set(key, e.target.value)} />
        ))}
      </div>
      {type === 'emergency' && (
        <label className="flex gap-2 text-sm">
          <input type="checkbox" checked={form.is24x7} onChange={(e) => set('is24x7', e.target.checked)} /> Open 24 hours
        </label>
      )}
      <Button type="submit">Save</Button>
    </form>
  );
}

export default function CivicCrudPanel() {
  const [type, setType] = useState('events');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    adminList(type, { page }).then((res) => setResult({ ...res, type })).catch((err) => toast.error(errorText(err)));
  }, [type, page]);
  useEffect(() => { load(); }, [load]);

  const run = async (action) => {
    try {
      await action();
      load();
    } catch (err) {
      toast.error(errorText(err));
    }
  };
  const patch = (item, body) => run(() => adminUpdate(type, item._id, body));
  const button = (label, onClick) => <Button size="sm" variant="outline" onClick={onClick}>{label}</Button>;
  const ready = result?.type === type;

  const stateText = (item) => {
    if (type === 'emergency') {
      const verified = item.verificationStatus === 'verified';
      return `${verified ? `Verified ${item.lastVerifiedAt ? formatDate(item.lastVerifiedAt) : ''}` : 'Not verified'}${item.isActive === false ? ', inactive' : ''}`;
    }
    return `${item.isPublished ? 'Published' : 'Draft'}${item.status === 'cancelled' ? ', cancelled' : ''}`;
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap gap-2 mb-4">
        {Object.entries(TYPES).map(([key, config]) => (
          <Button key={key} size="sm" variant={type === key ? 'primary' : 'outline'}
            onClick={() => { setType(key); setPage(1); }}>{config.label}</Button>
        ))}
        <Button size="sm" variant="success" onClick={() => setEditing({})}>Add new</Button>
      </div>
      {!ready && <p className="text-sm">Loading...</p>}
      {ready && result.data.length === 0 && <p className="text-sm text-slate-500">No records yet.</p>}
      {ready && result.data.map((item) => (
        <div key={item._id} className="border-t border-slate-100 py-3 text-sm space-y-2">
          <p><strong>{item.title || item.name}</strong> <span className="text-slate-500">{stateText(item)}</span></p>
          <div className="flex flex-wrap gap-2">
            {button('Edit', () => setEditing(item))}
            {type !== 'emergency' && button(item.isPublished ? 'Unpublish' : 'Publish',
              () => patch(item, { isPublished: !item.isPublished }))}
            {type === 'events' && item.status !== 'cancelled' && button('Cancel event',
              () => window.confirm('Cancel this event?') && patch(item, { status: 'cancelled' }))}
            {type === 'emergency' && (
              <>
                {button(item.verificationStatus === 'verified' ? 'Verified today' : 'Verify',
                  () => window.confirm('Have you confirmed this number yourself?') &&
                    patch(item, { verificationStatus: 'verified', lastVerifiedAt: new Date().toISOString() }))}
                {item.verificationStatus === 'verified' && button('Unverify',
                  () => patch(item, { verificationStatus: 'unverified' }))}
                {button(item.isActive === false ? 'Activate' : 'Deactivate',
                  () => patch(item, { isActive: item.isActive === false }))}
              </>
            )}
            {button('Delete', () => window.confirm('Delete permanently?') && run(() => adminDelete(type, item._id)))}
          </div>
        </div>
      ))}
      {ready && result.pagination.pages > 1 && (
        <div className="flex gap-3 items-center mt-3 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {result.pagination.pages}</span>
          <Button size="sm" variant="outline" disabled={page >= result.pagination.pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={editing?._id ? 'Edit record' : 'Add record'}>
        {editing && <RecordForm type={type} record={editing} onSaved={() => { setEditing(null); load(); }} />}
      </Modal>
    </section>
  );
}