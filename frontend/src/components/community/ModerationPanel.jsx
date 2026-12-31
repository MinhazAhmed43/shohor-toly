import { useCallback, useEffect, useState } from 'react';
import * as api from '../../services/communityService';
import { card, link, input, fail } from './shared';

const ACTIONS = { review: 'Mark reviewing', hide: 'Hide content', restore: 'Restore', warn: 'Warn user', restrict: 'Suspend user', dismiss: 'Dismiss' };

export default function ModerationPanel({ neighborhoodId }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('pending');
  const [notes, setNotes] = useState({});
  const load = useCallback(async () => {
    try { setItems((await api.list(neighborhoodId, 'reports', { status, limit: 50 })).data); } catch (e) { fail(e); }
  }, [neighborhoodId, status]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action) => {
    if (action === 'restrict' && !window.confirm('Suspend this member?')) return;
    try {
      await api.update(neighborhoodId, `reports/${id}`, { action, note: notes[id] || '' });
      await load();
    } catch (e) { fail(e); }
  };

  return (
    <section className="space-y-3">
      <h2 className="font-bold">Content reports</h2>
      <select aria-label="Report status" className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
        {['pending', 'reviewing', 'resolved', 'dismissed'].map((s) => <option key={s}>{s}</option>)}
      </select>
      {!items.length && <p className="text-sm text-slate-500">No {status} reports.</p>}
      {items.map((r) => {
        const t = r.target || {};
        return (
          <div key={r._id} className={card}>
            <p className="text-xs text-slate-500">
              {r.targetType}, {r.reason}, by {r.targetAuthor?.name}, reported by {r.reporter?.name} ({t.moderationState || 'missing'})
            </p>
            <p className="text-sm whitespace-pre-line">{t.content || t.title || t.question}{'\n'}{t.description || t.body}</p>
            {r.details && <p className="text-xs">{r.details}</p>}
            <input aria-label="Review note" className={input} maxLength={500} placeholder="Note or warning text"
              value={notes[r._id] || ''} onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })} />
            <div className="flex flex-wrap gap-3">
              {Object.entries(ACTIONS).map(([a, label]) => <button key={a} className={link} onClick={() => act(r._id, a)}>{label}</button>)}
            </div>
          </div>
        );
      })}
    </section>
  );
}