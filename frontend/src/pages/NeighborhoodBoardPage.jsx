import ImageUpload from '../components/common/ImageUpload';
import { useState } from 'react';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import { Tabs, useCommunityList, input, card, link } from '../components/community/shared';
import ModerationPanel from '../components/community/ModerationPanel';
import { Report } from './NeighborhoodFeedPage';
import { useAuth } from '../context/AuthContext';
import { EVENT_CATEGORIES, formatDateTime } from '../utils/civicLabels';
import * as api from '../services/communityService';

const TITLES = { polls: 'Polls', events: 'Events', notices: 'Notices' };
const NOTICE_TYPES = ['general', 'utility', 'road_drainage', 'meeting', 'safety', 'water', 'electricity',
  'road_traffic', 'maintenance', 'emergency', 'important', 'other'];
const SOURCES = {
  admin_announcement: 'Official Admin Announcement', officially_verified: 'Officially Verified',
  resident_submission: 'Verified Resident Submission', unverified: 'Unverified Information'
};
const EMPTY = {
  polls: { question: '', options: '', endsAt: '', visibility: 'members_only' },
  events: { title: '', description: '', category: 'community', venue: '', startDate: '', endDate: '', image: '', visibility: 'members_only' },
  notices: { title: '', body: '', type: 'general', label: 'admin_announcement', expiresAt: '', isPinned: false, visibility: 'members_only' }
};
// ISO date to the value a datetime-local input expects
const toLocal = (v) => (v ? new Date(new Date(v) - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');
const toIso = (v) => (v ? new Date(v).toISOString() : null);
const words = (v) => v.replaceAll('_', ' ');

export default function NeighborhoodBoardPage({ path }) {
  const { user } = useAuth();
  const [archive, setArchive] = useState(false);
  const { slug, hood, items, access, page, pages, loading, error, run, load } = useCommunityList(path, archive ? { expired: 'true' } : {});
  const [form, setForm] = useState(EMPTY[path]);
  const [editing, setEditing] = useState(null);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const reset = () => { setForm(EMPTY[path]); setEditing(null); };
  const canCreate = access.isMember;
  const field = (key, label, type = 'text') => (
    <label className="block text-xs text-slate-600">{label}
      <input type={type} className={input} value={form[key]} onChange={set(key)} />
    </label>
  );
  const choose = (key, values, names = words) => (
    <select aria-label={key} className={input} value={form[key]} onChange={set(key)}>
      {values.map((v) => <option key={v} value={v}>{typeof names === 'function' ? names(v) : names[v]}</option>)}
    </select>
  );

  const submit = async () => {
    const body = { ...form };
    if (path === 'polls') {
      body.options = form.options.split('\n').map((o) => o.trim()).filter(Boolean);
      body.endsAt = toIso(form.endsAt);
    }
    if (path === 'events') {
      body.startDate = toIso(form.startDate);
      body.endDate = toIso(form.endDate);
      body.images = form.image.trim() ? [form.image.trim()] : [];
      delete body.image;
      if (!editing) body.isPublished = access.isAdmin;
    }
    if (path === 'notices') body.expiresAt = toIso(form.expiresAt);
    const done = await run(() => (editing
      ? api.update(hood._id, `${path}/${editing}`, body)
      : api.create(hood._id, path, body)));
    if (done) reset();
  };

  const edit = (item) => {
    setEditing(item._id);
    const next = Object.fromEntries(Object.keys(EMPTY[path]).map((k) => [k, item[k] ?? EMPTY[path][k]]));
    if (path === 'events') {
      Object.assign(next, { startDate: toLocal(item.startDate), endDate: toLocal(item.endDate), image: item.images?.[0] || '' });
    } else next.expiresAt = toLocal(item.expiresAt);
    setForm(next);
    window.scrollTo(0, 0);
  };
  const del = (item) => window.confirm('Delete this?') && run(() => api.remove(hood._id, `${path}/${item._id}`));

  return (
    <div>
      <PageHeader title={TITLES[path]} subtitle={hood?.name || ''} breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {path === 'polls' && <p className="text-xs text-slate-500">Informal community polls, not an official or legally binding election.</p>}
        {canCreate && (
          <div className={card}>
            {path === 'polls' && (<>
              {field('question', 'Question')}
              <textarea aria-label="Options" className={input} rows={3} placeholder="Options, one per line (2 to 8)" value={form.options} onChange={set('options')} />
              {field('endsAt', 'Voting ends', 'datetime-local')}
            </>)}
            {path === 'events' && (<>
              {field('title', 'Title')}
              <textarea aria-label="Description" className={input} rows={3} placeholder="Description (10 characters or more)" value={form.description} onChange={set('description')} />
              {choose('category', Object.keys(EVENT_CATEGORIES), EVENT_CATEGORIES)}
              {field('venue', 'Venue')}
              {field('startDate', 'Starts', 'datetime-local')}
              {field('endDate', 'Ends', 'datetime-local')}
              {field('image', 'Cover image https link (optional)')}
              <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
            </>)}
            {path === 'notices' && (<>
              {field('title', 'Title')}
              <textarea aria-label="Notice" className={input} rows={3} placeholder="Notice text" value={form.body} onChange={set('body')} />
              {choose('type', NOTICE_TYPES)}
              {access.isAdmin && choose('label', ['admin_announcement', 'unverified',
                ...(user?.role === 'admin' ? ['officially_verified'] : []),
                ...(form.label === 'resident_submission' ? ['resident_submission'] : [])], SOURCES)}
              {field('expiresAt', 'Expires (optional)', 'datetime-local')}
              {access.isAdmin
                ? <label className="text-sm flex gap-2"><input type="checkbox" checked={form.isPinned} onChange={set('isPinned')} />Pin this notice</label>
                : <p className="text-xs text-amber-700">Your notice will appear after an admin approves it.</p>}
            </>)}
            {choose('visibility', ['members_only', 'public'])}
            <Button onClick={submit}>{editing ? 'Save' : access.isAdmin || path === 'polls' ? 'Publish' : path === 'events' ? 'Suggest event' : 'Suggest notice'}</Button>
            {editing && <button className={link} onClick={reset}>Cancel</button>}
          </div>
        )}
        {path === 'notices' && (
          <button className={link} onClick={() => setArchive(!archive)}>
            {archive ? 'Show current notices' : 'Show archive'}
          </button>
        )}
        {loading && <p className="text-center text-slate-500">Loading...</p>}
        {error && <p className="text-center text-red-600">{error}</p>}
        {!loading && !error && !items.length && <p className="text-center text-slate-500">Nothing here yet.</p>}
        {items.map((item) => (
          <article key={item._id} className={card}>
            <h3 className="font-bold">{item.isPinned && '📌 '}{item.question || item.title}</h3>
            {path === 'polls' && (<>
              <p className="text-xs text-slate-500">{item.state}, ends {formatDateTime(item.endsAt)}, {item.totalVotes} votes</p>
              {item.options.map((o) => (
                <button key={o._id} disabled={!item.canVote}
                  className="w-full flex justify-between border border-slate-200 rounded-lg px-3 py-2 text-sm"
                  onClick={() => window.confirm(`Vote for "${o.text}"? You cannot change it.`)
                    && run(() => api.create(hood._id, `polls/${item._id}/vote`, { optionId: o._id }))}>
                  <span>{item.myVote === o._id && '✓ '}{o.text}</span>
                  <span>{o.votes} ({item.totalVotes ? Math.round((o.votes / item.totalVotes) * 100) : 0}%)</span>
                </button>
              ))}
              {item.canClose && <button className={link} onClick={() => run(() => api.update(hood._id, `polls/${item._id}/close`))}>Close poll</button>}
              {item.canDelete && <button className={link} onClick={() => del(item)}>Delete</button>}
            </>)}
            {path === 'events' && (<>
              <p className="text-xs text-slate-500">
                {formatDateTime(item.startDate)} to {formatDateTime(item.endDate)}, {item.venue}, {EVENT_CATEGORIES[item.category]},
                {' '}{item.source}{!item.isPublished && ' (waiting for approval)'}{item.status === 'cancelled' && ' (cancelled)'}
              </p>
              {item.images?.[0] && <img src={item.images[0]} alt={item.title} className="rounded-lg max-h-64 w-full object-cover" />}
              <p className="text-sm whitespace-pre-line">{item.description}</p>
              {access.isAdmin && (
                <button className={link} onClick={() => run(() => api.update(hood._id, `events/${item._id}`, { isPublished: !item.isPublished }))}>
                  {item.isPublished ? 'Unpublish' : 'Publish'}
                </button>
              )}
            </>)}
            {path === 'notices' && (<>
              <p className="text-xs text-slate-500">
                {SOURCES[item.label]}, {words(item.type)}, {item.author?.name}, {formatDateTime(item.createdAt)}
                {item.expiresAt && `, expires ${formatDateTime(item.expiresAt)}`}
              </p>
              <p className="text-sm whitespace-pre-line">{item.body}</p>
              {item.isApproved === false && <p className="text-xs font-semibold text-amber-700">Waiting for approval, not official yet</p>}
              {item.isApproved === false && access.isAdmin && (
                <Button onClick={() => run(() => api.update(hood._id, `notices/${item._id}`, { isApproved: true }))}>Approve</Button>
              )}
            </>)}
            {path !== 'polls' && access.isAdmin && (
              <div className="flex gap-3">
                <button className={link} onClick={() => edit(item)}>Edit</button>
                <button className={link} onClick={() => del(item)}>Delete</button>
              </div>
            )}
            {path !== 'events' && access.isMember && item.author?._id !== user?._id && item.author?._id !== user?.id && (
              <Report id={hood._id} type={path === 'polls' ? 'poll' : 'notice'} target={item._id} />
            )}
          </article>
        ))}
        {page < pages && <Button onClick={() => load(page + 1)}>Load more</Button>}
        {path === 'notices' && access.isAdmin && <ModerationPanel neighborhoodId={hood._id} />}
      </div>
    </div>
  );
}