import { useCallback, useEffect, useState } from 'react';
import { card, input, link, fail } from '../community/shared';
import * as api from '../../services/chatService';

const ACTIONS = { review: 'Mark reviewing', hide: 'Hide message', restore: 'Restore', warn: 'Warn user', dismiss: 'Dismiss' };

// Without neighborhoodId it shows all reports (main admin only)
export default function ChatModerationPanel({ neighborhoodId }) {
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState(null);
  const [notes, setNotes] = useState({});
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const load = useCallback(async () => {
    try {
      const res = await api.reports({ neighborhoodId, status, page });
      setItems(res.data);
      setPages(res.pagination.pages);
    } catch (e) { fail(e); }
  }, [neighborhoodId, status, page]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, action) => {
    if (action === 'hide' && !window.confirm('Hide this message?')) return;
    try {
      await api.review(id, { action, note: notes[id] || '' });
      setHistory(null);
      await load();
    } catch (e) { fail(e); }
  };

  const showHistory = async () => {
    try { setHistory((await api.moderationLog({ neighborhoodId, limit: 50 })).data); } catch (e) { fail(e); }
  };

  return (
    <section className="space-y-3">
      <h2 className="font-bold">Chat reports</h2>
      <select aria-label="Chat report status" className={input} value={status}
        onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
        {['pending', 'reviewing', 'resolved', 'dismissed'].map((s) => <option key={s}>{s}</option>)}
      </select>
      {!items.length && <p className="text-sm text-slate-500">No {status} reports.</p>}
      {items.map((r) => (
        <div key={r._id} className={card}>
          <p className="text-xs text-slate-500">
            {r.neighborhood?.name || 'Private chat'}, {r.reason}, message by {r.targetUser?.name}, reported by {r.reporter?.name}
          </p>
          <p className="text-sm whitespace-pre-line break-words">{r.textSnapshot}</p>
          {r.details && <p className="text-xs">{r.details}</p>}
          <input aria-label="Review note" className={input} maxLength={500} placeholder="Note or warning text"
            value={notes[r._id] || ''} onChange={(e) => setNotes({ ...notes, [r._id]: e.target.value })} />
          <div className="flex flex-wrap gap-3">
            {Object.entries(ACTIONS).map(([a, label]) => (
              <button key={a} className={link} onClick={() => act(r._id, a)}>{label}</button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-3">
        {page > 1 && <button className={link} onClick={() => setPage(page - 1)}>Previous</button>}
        {page < pages && <button className={link} onClick={() => setPage(page + 1)}>Next</button>}
        <button className={link} onClick={showHistory}>Show moderation history</button>
      </div>
      {history?.map((h) => (
        <p key={h._id} className="text-xs text-slate-600">
          {new Date(h.createdAt).toLocaleString()}: {h.moderator?.name}, {h.action} {h.note}
        </p>
      ))}
    </section>
  );
}