import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import StatusBadge from '../components/neighborhood/StatusBadge';
import { Tabs } from '../components/community/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/neighborhoodService';
import StatsPanel from '../components/neighborhood/StatsPanel';
import LocalServices from '../components/neighborhood/LocalServices';
import { openGroup } from '../services/chatService';

const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';

export default function NeighborhoodDetailsPage() {
  const { slug } = useParams();
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [item, setItem] = useState(null);
  const [membership, setMembership] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ proofType: 'neighbor_reference', method: 'neighbor_vouch', note: '' });

  const load = useCallback(async () => {
    try {
      const { data } = await api.getNeighborhood(slug);
      setItem(data);
      setMembership(isAuthenticated ? (await api.myMembership(data._id)).data : null);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [slug, isAuthenticated]);

  useEffect(() => { load(); }, [load]);

  const run = async (request, message) => {
    setBusy(true);
    try {
      await request();
      toast.success(message);
      await load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const join = () => {
    if (!isAuthenticated) return navigate('/login', { state: { from: location } });
    run(() => api.joinNeighborhood(item._id), 'Join request sent');
  };

  const openChat = async () => {
    try {
      const { data } = await openGroup(item._id);
      navigate(`/chat/${data._id}`, { state: { info: data } });
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (error) return <p className="p-8 text-center text-red-600">{error}</p>;
  if (!item) return <div className="max-w-3xl mx-auto m-6 h-64 rounded-2xl bg-slate-100 animate-pulse" />;

  const status = membership?.status;
  return (
    <div>
      <PageHeader title={item.name} subtitle={`Ward ${item.ward}${item.area ? ` · ${item.area.name}` : ''}, ${item.city}`} breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {item.coverImage && <img src={item.coverImage} alt={item.name} className="w-full rounded-2xl max-h-64 object-cover" />}
        <p className="bg-white border border-slate-200 rounded-2xl p-4 text-sm text-slate-700 whitespace-pre-line">{item.description}</p>
        {status && <p className="text-sm">Your status: <StatusBadge status={status} /></p>}
        {status === 'rejected' && membership.rejectionReason && <p className="text-sm text-red-600">{membership.rejectionReason}</p>}
        {(!status || status === 'left' || status === 'rejected') && (
          <Button onClick={join} disabled={busy}>Join Community</Button>
        )}
        {status === 'pending' && (membership.verification?.submittedAt ? (
          <p className="text-sm text-slate-600">Verification submitted. Waiting for review.</p>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <h3 className="font-bold">Resident verification</h3>
            <p className="text-xs text-slate-500">Do not write NID or other ID numbers.</p>
            <select aria-label="Proof type" className={input} value={form.proofType}
              onChange={(e) => setForm({ ...form, proofType: e.target.value })}>
              <option value="neighbor_reference">Neighbor reference</option>
              <option value="in_person">In person</option>
              <option value="utility_bill_shown">Utility bill (show in person)</option>
              <option value="other">Other</option>
            </select>
            <select aria-label="Verification method" className={input} value={form.method}
              onChange={(e) => setForm({ ...form, method: e.target.value })}>
              <option value="neighbor_vouch">A neighbor vouches for me</option>
              <option value="phone_call">Phone call</option>
              <option value="local_admin_visit">Local admin visit</option>
            </select>
            <textarea aria-label="Note" placeholder="Note (optional)" maxLength={500} className={input}
              value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            <Button disabled={busy} onClick={() => run(() => api.submitVerification(item._id, form), 'Verification submitted')}>
              Submit
            </Button>
          </div>
        ))}
        {(status === 'approved' || user?.role === 'admin') && (
          <Button onClick={openChat}>Open group chat</Button>
        )}
        <h2 className="font-bold text-slate-900">Statistics and activity</h2>
        <StatsPanel id={item._id} slug={slug} />
        <LocalServices id={item._id} slug={slug} />
      </div>
    </div>
  );
}