import ImageUpload from '../components/common/ImageUpload';
import { useState } from 'react';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import { Tabs, useCommunityList, input, card, link } from '../components/community/shared';
import { Report } from './NeighborhoodFeedPage';
import * as api from '../services/communityService';

const TYPES = {
  'help-requests': {
    title: 'Help and support',
    categories: ['Emergency Help', 'Blood Request', 'Borrow & Lend', 'Service Needed', 'Volunteer Support', 'General Assistance'],
    statuses: ['open', 'in_progress', 'resolved', 'cancelled']
  },
  'lost-found': {
    title: 'Lost and found',
    categories: ['Lost Item', 'Found Item', 'Lost Pet', 'Found Pet', 'Other'],
    statuses: ['open', 'claimed', 'resolved', 'closed']
  }
};

// One page for both Help requests and Lost & Found
export default function NeighborhoodListingPage({ path }) {
  const type = TYPES[path];
  const empty = { title: '', description: '', category: type.categories[0], visibility: 'members_only', approximateLocation: '', image: '' };
  const [filters, setFilters] = useState({ category: '', status: '', search: '' });
  const { slug, hood, items, access, page, pages, loading, error, run, load } = useCommunityList(path, filters);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const filter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const reset = () => { setForm(empty); setEditing(null); };
  const options = (list) => list.map((v) => <option key={v} value={v}>{v.replace('_', ' ')}</option>);

  const submit = async () => {
    const done = await run(() => (editing
      ? api.update(hood._id, `${path}/${editing}`, form)
      : api.create(hood._id, path, form)));
    if (done) reset();
  };

  return (
    <div>
      <PageHeader title={type.title} subtitle={hood?.name || ''} breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {path === 'help-requests' && (
          <p className="text-sm bg-amber-50 border border-amber-200 rounded-lg p-3">
            This is community help, not an emergency service. In a real emergency call 999.
          </p>
        )}
        {access.isMember && (
          <div className={card}>
            <input aria-label="Title" className={input} maxLength={150} placeholder="Title" value={form.title} onChange={set('title')} />
            <textarea aria-label="Description" className={input} rows={3} maxLength={2000} value={form.description}
              placeholder="Details. Do not write phone numbers or full addresses." onChange={set('description')} />
            <div className="grid sm:grid-cols-2 gap-2">
              <select aria-label="Category" className={input} value={form.category} onChange={set('category')}>{options(type.categories)}</select>
              <select aria-label="Visibility" className={input} value={form.visibility} onChange={set('visibility')}>
                <option value="members_only">Members only</option>
                <option value="public">Public</option>
              </select>
            </div>
            <input aria-label="Area" className={input} maxLength={150} placeholder="Approximate area (optional)"
              value={form.approximateLocation} onChange={set('approximateLocation')} />
            <input aria-label="Image link" className={input} placeholder="Image link, https only (optional)" value={form.image} onChange={set('image')} />
            <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
            {form.image && <img src={form.image} alt="Preview" className="max-h-48 rounded-lg" />}
            <Button disabled={!form.title.trim() || !form.description.trim()} onClick={submit}>{editing ? 'Save' : 'Create'}</Button>
            {editing && <button className={link} onClick={reset}>Cancel</button>}
          </div>
        )}
        <div className="grid sm:grid-cols-3 gap-2">
          <input aria-label="Search" className={input} placeholder="Search" value={filters.search} onChange={filter('search')} />
          <select aria-label="Filter by category" className={input} value={filters.category} onChange={filter('category')}>
            <option value="">All categories</option>{options(type.categories)}
          </select>
          <select aria-label="Filter by status" className={input} value={filters.status} onChange={filter('status')}>
            <option value="">All statuses</option>{options(type.statuses)}
          </select>
        </div>
        {loading && <p className="text-center text-slate-500">Loading...</p>}
        {error && <p className="text-center text-red-600">{error}</p>}
        {!loading && !error && !items.length && <p className="text-center text-slate-500">Nothing here yet.</p>}
        {items.map((item) => (
          <article key={item._id} className={card}>
            <h3 className="font-bold">{item.title}</h3>
            <p className="text-xs text-slate-500">
              {item.category}, {item.status.replace('_', ' ')}, {item.author?.name}, {new Date(item.createdAt).toLocaleDateString()}
              {item.approximateLocation && `, ${item.approximateLocation}`}
            </p>
            <p className="text-sm whitespace-pre-line break-words">{item.description}</p>
            {item.image && <img src={item.image} alt={item.title} className="rounded-lg max-h-72 w-full object-cover" />}
            <div className="flex gap-3 items-center">
              {(item.canEdit || access.isAdmin) && (
                <select aria-label="Status" className="text-xs border rounded" value={item.status}
                  onChange={(e) => run(() => api.update(hood._id, `${path}/${item._id}`, { status: e.target.value }))}>
                  {options(type.statuses)}
                </select>
              )}
              {item.canEdit && <button className={link} onClick={() => {
                setEditing(item._id);
                setForm(Object.fromEntries(Object.keys(empty).map((k) => [k, item[k] || ''])));
                window.scrollTo(0, 0);
              }}>Edit</button>}
              {access.isMember && !item.canEdit && (
                <Report id={hood._id} type={path === 'lost-found' ? 'lost_found' : 'help'} target={item._id} />
              )}
              {item.canDelete && <button className={link}
                onClick={() => window.confirm('Delete this?') && run(() => api.remove(hood._id, `${path}/${item._id}`))}>Delete</button>}
            </div>
          </article>
        ))}
        {page < pages && <Button onClick={() => load(page + 1)}>Load more</Button>}
      </div>
    </div>
  );
}