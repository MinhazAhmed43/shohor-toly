import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import { input, link, fail } from '../community/shared';
import * as api from '../../services/chatService';

const EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const REASONS = ['inappropriate', 'harassment', 'spam', 'scam', 'unsafe', 'other'];
const newClientId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Add or replace by ID, so a message never appears twice
const merge = (list, incoming) => {
  const map = new Map(list.map((m) => [m._id, m]));
  incoming.forEach((m) => map.set(m._id, m));
  return [...map.values()].sort((a, b) => a._id.localeCompare(b._id));
};

export default function ChatWindow({ id, info, socket, user, onRead }) {
  const myId = user.id || user._id;
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ loading: true, hasMore: false, canSend: false, canModerate: false, error: '' });
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState([]);
  const [blocked, setBlocked] = useState(false);
  const [people, setPeople] = useState(null);
  const clientId = useRef(newClientId());
  const bottom = useRef(null);
  const other = info?.other;

  const read = useCallback(() => {
    if (document.visibilityState === 'visible') api.markRead(id).then(onRead).catch(() => {});
  }, [id, onRead]);

  const load = useCallback(async (before) => {
    try {
      const res = await api.messages(id, before);
      setItems((list) => merge(list, res.data));
      setMeta((m) => ({
        loading: false, error: '', canSend: res.canSend, canModerate: res.canModerate,
        // a reload of the newest page must not bring back "load older"
        hasMore: before || m.loading ? res.hasMore : m.hasMore
      }));
      if (!before) read();
    } catch (e) {
      setMeta((m) => ({ ...m, loading: false, error: e.message }));
    }
  }, [id, read]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    document.addEventListener('visibilitychange', read);
    return () => document.removeEventListener('visibilitychange', read);
  }, [read]);

  useEffect(() => {
    if (!other) return;
    api.blocks().then((r) => setBlocked(r.data.some((b) => b.blocked?._id === other._id))).catch(() => {});
  }, [other?._id]);

  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit('conversation:join', id, (res) => setOnline(res?.online || []));
    const onConnect = () => { join(); load(); }; // reload what was missed while offline
    const onNew = (m) => {
      if (m.conversation !== id) return;
      setItems((list) => merge(list, [m]));
      if ((m.sender?._id) !== myId) read();
    };
    const onUpdated = (m) => setItems((list) => list.map((x) => (x._id === m._id ? m : x)));
    const onPresence = ({ userId, online: on }) =>
      setOnline((list) => (on ? [...new Set([...list, userId])] : list.filter((u) => u !== userId)));
    socket.on('connect', onConnect);
    socket.on('message:new', onNew);
    socket.on('message:updated', onUpdated);
    socket.on('presence', onPresence);
    if (socket.connected) join();
    return () => {
      socket.emit('conversation:leave', id);
      socket.off('connect', onConnect);
      socket.off('message:new', onNew);
      socket.off('message:updated', onUpdated);
      socket.off('presence', onPresence);
    };
  }, [socket, id, load, read, myId]);

  const lastId = items[items.length - 1]?._id;
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [lastId]);

  const apply = async (request) => {
    try {
      const { data } = await request();
      setItems((list) => merge(list, [data]));
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };

  const submit = async (e) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    const ok = await apply(() => (editing
      ? api.edit(editing, value)
      : api.send(id, { text: value, clientId: clientId.current })));
    if (ok) {
      setText('');
      setEditing(null);
      clientId.current = newClientId(); // a failed send keeps the old ID, so retry is safe
      onRead();
    }
    setBusy(false);
  };

  const toggleBlock = async () => {
    if (!blocked && !window.confirm(`Block ${other.name}?`)) return;
    try {
      await (blocked ? api.unblock(other._id) : api.block(other._id));
      setBlocked(!blocked);
      load();
    } catch (e) { fail(e); }
  };

  const report = async (messageId, reason) => {
    if (!window.confirm(`Report this message as ${reason}?`)) return;
    try {
      await api.report(messageId, reason);
      toast.success('Report sent');
    } catch (e) { fail(e); }
  };

  const showMembers = async () => {
    if (people) return setPeople(null);
    try { setPeople((await api.members(info.neighborhood._id)).data); } catch (e) { fail(e); }
  };

  const title = info?.neighborhood?.name || other?.name || 'Conversation';

  return (
    <section className="flex flex-col h-[70dvh] bg-white border border-slate-200 rounded-2xl overflow-hidden">
      <header className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2">
        <Link to="/chat" className={`${link} md:hidden`}>Back</Link>
        <div className="flex-1 min-w-0">
          <h2 className="font-bold truncate">{title}</h2>
          <p className="text-xs text-slate-500">
            {other ? (online.includes(other._id) ? '🟢 Online' : 'Offline') : `${online.length} online`}
          </p>
        </div>
        {info?.neighborhood && <button className={link} onClick={showMembers}>Members</button>}
        {other && <button className={link} onClick={toggleBlock}>{blocked ? 'Unblock' : 'Block'}</button>}
      </header>

      {people && (
        <ul className="max-h-40 overflow-y-auto border-b border-slate-200 px-3 py-2 text-sm">
          {people.map((p) => (
            <li key={p._id}>
              {online.includes(p.user?._id) && '🟢 '}{p.user?.name}{p.membershipRole === 'local_admin' && ' (admin)'}
            </li>
          ))}
        </ul>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {meta.loading && [1, 2, 3].map((n) => <div key={n} className="h-10 w-2/3 rounded-xl bg-slate-100 animate-pulse" />)}
        {meta.error && <p className="text-center text-sm text-red-600">{meta.error}</p>}
        {meta.hasMore && <button className={`${link} block mx-auto`} onClick={() => load(items[0]?._id)}>Load older messages</button>}
        {!meta.loading && !meta.error && !items.length && <p className="text-center text-sm text-slate-500">No messages yet. Say hello!</p>}
        {items.map((m) => {
          const mine = m.sender?._id === myId;
          const counts = m.reactions.reduce((all, r) => ({ ...all, [r.emoji]: (all[r.emoji] || 0) + 1 }), {});
          return (
            <div key={m._id} className={`flex gap-2 ${mine ? 'justify-end' : ''}`}>
              {!mine && (m.sender?.profileImage
                ? <img src={m.sender.profileImage} alt="" className="w-7 h-7 rounded-full object-cover" />
                : <span className="w-7 h-7 rounded-full bg-slate-200 text-xs flex items-center justify-center">{m.sender?.name?.[0]}</span>)}
              <div className="max-w-[80%]">
                <div className={`rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-blue-50' : 'bg-slate-100'}`}>
                  {!mine && <p className="text-xs font-semibold">{m.sender?.name}</p>}
                  <p className={`whitespace-pre-line break-words ${m.deleted ? 'italic text-slate-400' : ''}`}>
                    {m.deleted ? 'Message deleted' : m.text}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {new Date(m.createdAt).toLocaleString()}{m.editedAt && !m.deleted && ' (edited)'}
                  </p>
                </div>
                {!m.deleted && (
                  <div className={`flex flex-wrap gap-2 items-center text-xs ${mine ? 'justify-end' : ''}`}>
                    {Object.entries(counts).map(([emoji, n]) => <span key={emoji}>{emoji} {n}</span>)}
                    {meta.canSend && (
                      <select aria-label="React" className="bg-transparent text-slate-500" value=""
                        onChange={(e) => apply(() => api.react(m._id, e.target.value))}>
                        <option value="" disabled>☺</option>
                        {EMOJIS.map((x) => <option key={x}>{x}</option>)}
                      </select>
                    )}
                    {mine && meta.canSend && <button className={link} onClick={() => { setEditing(m._id); setText(m.text); }}>Edit</button>}
                    {(mine || meta.canModerate) && (
                      <button className={link}
                        onClick={() => window.confirm('Delete this message?') && apply(() => api.remove(m._id))}>Delete</button>
                    )}
                    {!mine && (
                      <select aria-label="Report" className="bg-transparent text-slate-500" value=""
                        onChange={(e) => report(m._id, e.target.value)}>
                        <option value="" disabled>Report</option>
                        {REASONS.map((r) => <option key={r}>{r}</option>)}
                      </select>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      {meta.canSend ? (
        <form onSubmit={submit} className="flex gap-2 border-t border-slate-200 p-2">
          {editing && <button type="button" className={link} onClick={() => { setEditing(null); setText(''); }}>Cancel</button>}
          <input aria-label="Message" className={input} maxLength={2000} value={text}
            placeholder="Write a message" onChange={(e) => setText(e.target.value)} />
          <Button type="submit" disabled={busy || !text.trim()}>{editing ? 'Save' : 'Send'}</Button>
        </form>
      ) : (!meta.loading && !meta.error && (
        <p className="border-t border-slate-200 p-3 text-center text-sm text-slate-500">You cannot send messages here.</p>
      ))}
    </section>
  );
}