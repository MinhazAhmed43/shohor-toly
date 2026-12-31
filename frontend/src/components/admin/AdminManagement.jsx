import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { input, card, link, fail } from '../community/shared';

const base = '/admin/management';
const LABELS = {
  promote_main: 'made Main Admin', remove_main: 'removed Main Admin',
  assign_local: 'made Local Admin', move_local: 'moved Local Admin', remove_local: 'removed Local Admin'
};

export default function AdminManagement() {
  const { user } = useAuth();
  const myId = user?.id || user?._id;
  const [admins, setAdmins] = useState({ mainAdmins: [], localAdmins: [] });
  const [hoods, setHoods] = useState([]);
  const [log, setLog] = useState([]);
  const [search, setSearch] = useState('');
  const [found, setFound] = useState([]);
  const [selected, setSelected] = useState(null);
  const [role, setRole] = useState('local');
  const [hoodId, setHoodId] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [a, h, l] = await Promise.all([
        apiClient.get(`${base}/admins`),
        apiClient.get('/admin/neighborhoods', { params: { limit: 100 } }),
        apiClient.get(`${base}/audit`, { params: { limit: 20 } })
      ]);
      setAdmins(a.data); setHoods(h.data); setLog(l.data);
    } catch (e) { fail(e); }
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (search.trim().length < 2) { setFound([]); return undefined; }
    let active = true;
    const timer = setTimeout(() => {
      apiClient.get(`${base}/users`, { params: { search } }).then((r) => active && setFound(r.data)).catch(fail);
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [search]);

  const run = async (question, request) => {
    if (!window.confirm(question)) return;
    setBusy(true);
    try {
      toast.success((await request()).message);
      setSelected(null); setSearch('');
      await load();
    } catch (e) { fail(e); }
    setBusy(false);
  };

  const save = () => (role === 'main'
    ? run(`Make ${selected.name} a Main Admin? They will control the whole website.`
        + (selected.role === 'merchant' ? ' Their merchant dashboard stops working while they are admin.' : ''),
    () => apiClient.post(`${base}/main-admins`, { userId: selected._id }))
    : run(`Make ${selected.name} a Local Admin?`,
      () => apiClient.put(`${base}/local-admins`, { userId: selected._id, neighborhoodId: hoodId })));

  return (
    <div className="space-y-4">
      <div className={card}>
        <h3 className="font-bold">Add an admin</h3>
        <input aria-label="Search user" className={input} placeholder="Search by name or email"
          value={search} onChange={(e) => { setSearch(e.target.value); setSelected(null); }} />
        {!selected && found.map((u) => (
          <button key={u._id} className="block w-full text-left text-sm bg-blue-50 rounded-lg px-3 py-2"
            onClick={() => setSelected(u)}>{u.name} ({u.email}), {u.role}</button>
        ))}
        {selected && <p className="text-sm">Selected: <b>{selected.name}</b> ({selected.email})</p>}
        <select aria-label="Admin role" className={input} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="local">Local Admin</option>
          <option value="main">Main Admin</option>
        </select>
        {role === 'local' && (
          <select aria-label="Neighborhood" className={input} value={hoodId} onChange={(e) => setHoodId(e.target.value)}>
            <option value="">Choose a neighborhood</option>
            {hoods.map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
          </select>
        )}
        <Button disabled={busy || !selected || (role === 'local' && !hoodId)} onClick={save}>Save admin</Button>
      </div>

      <div className={card}>
        <h3 className="font-bold">Main Admins</h3>
        {admins.mainAdmins.map((a) => (
          <div key={a._id} className="flex justify-between gap-2 text-sm">
            <span className="break-all">{a.name} ({a.email})</span>
            {a._id === myId ? <span className="text-xs text-slate-500">You</span> : (
              <button className={link} disabled={busy} onClick={() => run(`Remove ${a.name} from Main Admin?`,
                () => apiClient.delete(`${base}/main-admins/${a._id}`))}>Remove</button>
            )}
          </div>
        ))}
      </div>

      <div className={card}>
        <h3 className="font-bold">Local Admins</h3>
        {!admins.localAdmins.length && <p className="text-sm text-slate-500">No Local Admins yet.</p>}
        {admins.localAdmins.map((m) => (
          <div key={m._id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="flex-1 break-all">{m.user.name}, {m.neighborhood.name}</span>
            <select aria-label="Move to" className="text-xs border rounded" value="" disabled={busy}
              onChange={(e) => {
                const target = hoods.find((h) => h._id === e.target.value);
                run(`Move ${m.user.name} to ${target.name}?`, () => apiClient.put(`${base}/local-admins`,
                  { userId: m.user._id, neighborhoodId: target._id, fromNeighborhoodId: m.neighborhood._id }));
              }}>
              <option value="" disabled>Move to...</option>
              {hoods.filter((h) => h._id !== m.neighborhood._id).map((h) => <option key={h._id} value={h._id}>{h.name}</option>)}
            </select>
            <button className={link} disabled={busy} onClick={() => run(`Remove ${m.user.name} as Local Admin?`,
              () => apiClient.delete(`${base}/local-admins/${m._id}`))}>Remove</button>
          </div>
        ))}
      </div>

      <div className={card}>
        <h3 className="font-bold">History (latest 20)</h3>
        {!log.length && <p className="text-sm text-slate-500">No changes yet.</p>}
        {log.map((l) => (
          <p key={l._id} className="text-xs text-slate-600">
            {new Date(l.createdAt).toLocaleString()}: {l.actor?.name} {LABELS[l.action]} {l.target?.name}
            {l.fromNeighborhood && ` from ${l.fromNeighborhood.name}`}{l.neighborhood && ` (${l.neighborhood.name})`}
          </p>
        ))}
      </div>
    </div>
  );
}