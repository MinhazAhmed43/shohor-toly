import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import * as api from '../../services/neighborhoodService';
import Button from '../common/Button';
import StatusBadge from './StatusBadge';
import Pager from './Pager';

const ACTIONS = { pending: ['approve', 'reject'], approved: ['suspend'], suspended: ['restore'] };

export default function MembershipPanel({ neighborhoodId, isMainAdmin = false }) {
  const [status, setStatus] = useState('pending');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    api.listMemberships(neighborhoodId, { status, page })
      .then(setResult)
      .catch((e) => setError(e.message));
  }, [neighborhoodId, status, page]);

  useEffect(() => { load(); }, [load]);

  const run = async (request) => {
    try {
      await request();
      toast.success('Updated');
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const review = (m, action) => {
    let rejectionReason;
    if (action === 'reject') {
      rejectionReason = window.prompt('Rejection reason (optional)');
      if (rejectionReason === null) return;
    } else if (!window.confirm(`${action} ${m.user?.name}?`)) return;
    run(() => api.reviewMembership(neighborhoodId, m._id, { action, rejectionReason }));
  };

  return (
    <div className="space-y-3">
      <select aria-label="Membership status" value={status}
        onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
        {['pending', 'approved', 'rejected', 'suspended', 'left'].map((s) => <option key={s}>{s}</option>)}
      </select>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!result && !error && <p className="text-sm text-slate-500">Loading...</p>}
      {result?.data.length === 0 && <p className="text-sm text-slate-500">No {status} memberships.</p>}
      {result?.data.map((m) => (
        <div key={m._id} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col sm:flex-row sm:justify-between gap-2">
          <div className="text-sm">
            <p className="font-semibold">{m.user?.name} <StatusBadge status={m.status} /></p>
            <p className="text-slate-500">{m.user?.email} · {m.membershipRole.replace('_', ' ')}</p>
            {m.verification?.proofType && (
              <p className="text-slate-500">
                Proof: {m.verification.proofType}, {m.verification.method}. {m.verification.note}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 items-start">
            {(isMainAdmin || m.membershipRole !== 'local_admin') && ACTIONS[m.status]?.map((a) => (
              <Button key={a} size="sm" variant={a === 'approve' || a === 'restore' ? 'success' : 'outline'}
                className="capitalize" onClick={() => review(m, a)}>{a}</Button>
            ))}
            {isMainAdmin && m.status === 'approved' && m.user && (
              <Button size="sm" variant="secondary" onClick={() => {
                const action = m.membershipRole === 'local_admin' ? 'remove' : 'assign';
                if (window.confirm(`${action} Local Admin: ${m.user.name}?`)) {
                  run(() => api.setLocalAdmin(neighborhoodId, m.user._id, action));
                }
              }}>
                {m.membershipRole === 'local_admin' ? 'Remove Local Admin' : 'Make Local Admin'}
              </Button>
            )}
          </div>
        </div>
      ))}
      <Pager pagination={result?.pagination} onChange={setPage} />
    </div>
  );
}