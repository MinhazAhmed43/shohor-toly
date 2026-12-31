import ImageUpload from '../components/common/ImageUpload';
import { useState } from 'react';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import { Tabs, useCommunityList, input, card, link, fail } from '../components/community/shared';
import * as api from '../services/communityService';

const CATEGORIES = ['General Discussion', 'Local News', 'Neighborhood Update', 'Public Announcement',
  'Community Help', 'Lost & Found', 'Event', 'Safety Alert', 'Other'];
const REASONS = ['inappropriate', 'harassment', 'spam', 'scam', 'fake_information', 'unsafe', 'other'];
const empty = { content: '', category: CATEGORIES[0], visibility: 'members_only', image: '' };

export function Report({ id, type, target }) {
  const send = async (reason) => {
    try {
      await api.create(id, 'reports', { targetType: type, targetId: target, reason });
      toast.success('Report sent');
    } catch (e) { fail(e); }
  };
  return (
    <select aria-label="Report" className="text-xs text-slate-500 bg-transparent" value=""
      onChange={(e) => send(e.target.value)}>
      <option value="" disabled>Report</option>
      {REASONS.map((r) => <option key={r} value={r}>{r.replace('_', ' ')}</option>)}
    </select>
  );
}

function Comments({ id, postId, member, onChange }) {
  const [items, setItems] = useState(null);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const base = `posts/${postId}/comments`;
  const load = async () => setItems((await api.list(id, base, { limit: 50 })).data);
  const run = async (request) => {
    try { await request(); await load(); onChange(); } catch (e) { fail(e); }
  };
  if (!items) return <button className={link} onClick={() => load().catch(fail)}>Show comments</button>;
  const submit = () => run(async () => {
    if (editing) await api.update(id, `${base}/${editing}`, { content: text });
    else await api.create(id, base, { content: text });
    setText(''); setEditing(null);
  });
  return (
    <div className="border-t border-slate-100 pt-2 space-y-2">
      {items.map((c) => (
        <div key={c._id} className="text-sm">
          <b>{c.author?.name}</b> <span className="whitespace-pre-line">{c.content}</span>
          <div className="flex gap-3">
            {c.canEdit && <button className={link} onClick={() => { setEditing(c._id); setText(c.content); }}>Edit</button>}
            {c.canDelete && <button className={link} onClick={() => run(() => api.remove(id, `${base}/${c._id}`))}>Delete</button>}
            {member && !c.canEdit && <Report id={id} type="comment" target={c._id} />}
          </div>
        </div>
      ))}
      {!items.length && <p className="text-xs text-slate-500">No comments yet.</p>}
      {member && (
        <div className="flex gap-2">
          <input aria-label="Comment" className={input} maxLength={1000} value={text}
            placeholder="Write a comment" onChange={(e) => setText(e.target.value)} />
          <Button disabled={!text.trim()} onClick={submit}>{editing ? 'Save' : 'Send'}</Button>
        </div>
      )}
    </div>
  );
}

export default function NeighborhoodFeedPage() {
  const [filters, setFilters] = useState({ category: '', search: '', sort: 'newest' });
  const { slug, hood, items, access, page, pages, loading, error, run, load } = useCommunityList('posts', filters);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const filter = (key) => (e) => setFilters({ ...filters, [key]: e.target.value });
  const reset = () => { setForm(empty); setEditing(null); };

  const submit = async () => {
    setBusy(true);
    const { image, ...body } = form;
    body.images = image.trim() ? [image.trim()] : [];
    const done = await run(() => (editing
      ? api.update(hood._id, `posts/${editing}`, body)
      : api.create(hood._id, 'posts', body)));
    if (done) reset();
    setBusy(false);
  };

  return (
    <div>
      <PageHeader title={hood?.name || 'Community feed'} subtitle="Community feed" breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {access.isMember && (
          <div className={card}>
            <textarea aria-label="Post" className={input} rows={3} maxLength={3000} value={form.content}
              placeholder="Share something with your neighbors" onChange={set('content')} />
            <div className="grid sm:grid-cols-2 gap-2">
              <select aria-label="Category" className={input} value={form.category} onChange={set('category')}>
                {CATEGORIES.filter((c) => access.isAdmin || c !== 'Public Announcement')
                  .map((c) => <option key={c}>{c}</option>)}
              </select>
              <select aria-label="Visibility" className={input} value={form.visibility} onChange={set('visibility')}>
                <option value="members_only">Members only</option>
                <option value="public">Public</option>
              </select>
            </div>
            <input aria-label="Image link" className={input} value={form.image}
              placeholder="Image link, https only (optional)" onChange={set('image')} />
            <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, image: url }))} />
            {form.image && <img src={form.image} alt="Preview" className="max-h-48 rounded-lg" />}
            <Button disabled={busy || !form.content.trim()} onClick={submit}>{editing ? 'Save post' : 'Post'}</Button>
            {editing && <button className={link} onClick={reset}>Cancel</button>}
          </div>
        )}
        <div className="grid sm:grid-cols-3 gap-2">
          <input aria-label="Search" className={input} placeholder="Search posts" value={filters.search} onChange={filter('search')} />
          <select aria-label="Filter by category" className={input} value={filters.category} onChange={filter('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Sort" className={input} value={filters.sort} onChange={filter('sort')}>
            <option value="newest">Newest</option>
            <option value="relevant">Most active</option>
          </select>
        </div>
        {loading && <p className="text-center text-slate-500">Loading...</p>}
        {error && <p className="text-center text-red-600">{error}</p>}
        {!loading && !error && !items.length && <p className="text-center text-slate-500">No posts yet.</p>}
        {items.map((p) => (
          <article key={p._id} className={card}>
            <p className="text-xs text-slate-500">
              {p.isPinned && '📌 '}<b>{p.author?.name}</b>, {new Date(p.createdAt).toLocaleString()}, {p.category}
              {p.visibility === 'public' ? ' (public)' : ' (members)'}
            </p>
            <p className="text-sm whitespace-pre-line break-words">{p.content}</p>
            {p.images?.map((src) => <img key={src} src={src} alt="" className="rounded-lg max-h-80 w-full object-cover" />)}
            <div className="flex flex-wrap gap-3 items-center">
              <button className={link} disabled={!access.isMember} aria-pressed={p.reacted}
                onClick={() => run(() => api.create(hood._id, `posts/${p._id}/reaction`))}>
                {p.reacted ? '❤️' : '🤍'} {p.reactionCount}
              </button>
              <span className="text-xs text-slate-500">{p.commentCount} comments</span>
              {p.canEdit && <button className={link} onClick={() => {
                setEditing(p._id);
                setForm({ content: p.content, category: p.category, visibility: p.visibility, image: p.images?.[0] || '' });
                window.scrollTo(0, 0);
              }}>Edit</button>}
              {p.canDelete && <button className={link}
                onClick={() => window.confirm('Delete this post?') && run(() => api.remove(hood._id, `posts/${p._id}`))}>Delete</button>}
              {p.canPin && <button className={link}
                onClick={() => run(() => api.update(hood._id, `posts/${p._id}/pin`, { isPinned: !p.isPinned }))}>
                {p.isPinned ? 'Unpin' : 'Pin'}</button>}
              {access.isMember && !p.canEdit && <Report id={hood._id} type="post" target={p._id} />}
            </div>
            <Comments id={hood._id} postId={p._id} member={access.isMember} onChange={load} />
          </article>
        ))}
        {page < pages && <Button onClick={() => load(page + 1)}>Load more</Button>}
      </div>
    </div>
  );
}