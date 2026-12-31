import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import * as api from '../../services/neighborhoodService';
import Button from '../common/Button';
import Pager from './Pager';

const card = 'bg-white border border-slate-200 rounded-2xl p-4 space-y-2';
const ACTIONS = { assign_local: 'assigned', move_local: 'moved', remove_local: 'removed' };

// Main Admin only. Assigning is done with "Make Local Admin" in the member list.
export default function LocalAdminPanel({ neighborhoodId, onChange }) {
  const [admins, setAdmins] = useState([]);
  const [history, setHistory] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    Promise.all([
      api.listMemberships(neighborhoodId, { status: 'approved', role: 'local_admin', limit: 50 }),
      api.adminHistory(neighborhoodId, { page })
    ])
      .then(([a, h]) => { setAdmins(a.data); setHistory(h); })
      .catch((e) => setError(e.message));
  }, [neighborhoodId, page]);

  // Press Refresh after assigning someone from the member list
  useEffect(() => { load(); }, [load]);

  const remove = async (m) => {
    if (!window.confirm(`Remove Local Admin: ${m.user?.name}?`)) return;
    try {
      await api.setLocalAdmin(neighborhoodId, m.user._id, 'remove');
      toast.success('Removed');
      load();
      onChange?.();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (error) return <p className="text-sm text-red-600">{error}</p>;

  return (
    <div className={card}>
      <div className="flex justify-between items-center">
        <h3 className="font-bold text-sm">Local Admins</h3>
        <Button size="sm" variant="outline" onClick={load}>Refresh</Button>
      </div>
      {history && !admins.length && <p className="text-sm text-slate-500">No Local Admin assigned.</p>}
      {admins.map((m) => (
        <div key={m._id} className="flex justify-between gap-2 text-sm">
          <span>{m.user?.name}</span>
          {m.user && <Button size="sm" variant="outline" onClick={() => remove(m)}>Remove</Button>}
        </div>
      ))}
      <h3 className="font-bold text-sm pt-2">Assignment history</h3>
      {history?.data.length === 0 && <p className="text-sm text-slate-500">No history yet.</p>}
      <ul className="space-y-1 text-xs text-slate-600">
        {history?.data.map((h) => (
          <li key={h._id}>
            {h.actor?.name} {ACTIONS[h.action]} {h.target?.name}, {new Date(h.createdAt).toLocaleDateString('en-GB')}
          </li>
        ))}
      </ul>
      <Pager pagination={history?.pagination} onChange={setPage} />
    </div>
  );
}