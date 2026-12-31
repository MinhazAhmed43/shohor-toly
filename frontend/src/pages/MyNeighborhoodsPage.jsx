import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import StatusBadge from '../components/neighborhood/StatusBadge';
import * as api from '../services/neighborhoodService';

export default function MyNeighborhoodsPage() {
  const [items, setItems] = useState(null);
  const [notes, setNotes] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.myNeighborhoods().then((r) => setItems(r.data)).catch((e) => setError(e.message));
    api.myNotifications().then((r) => setNotes(r.data)).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  const leave = async (id) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await api.leaveNeighborhood(id);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const markRead = async () => {
    try {
      await api.readNotifications();
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="My Neighborhoods" breadcrumb="My Neighborhoods"
        action={<Link to="/neighborhoods" className="text-sm font-semibold text-blue-700">Browse neighborhoods</Link>} />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-3">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!items && !error && <p className="text-sm text-slate-500">Loading...</p>}
        {items?.length === 0 && <p className="text-sm text-slate-500">You have not joined any neighborhood yet.</p>}
        {items?.filter((m) => m.neighborhood).map((m) => (
          <div key={m._id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap justify-between gap-2">
            <div>
              <Link to={`/neighborhoods/${m.neighborhood.slug}`} className="font-semibold">{m.neighborhood.name}</Link>{' '}
              <StatusBadge status={m.status} />
              <p className="text-xs text-slate-500">Ward {m.neighborhood.ward} · {m.membershipRole.replace('_', ' ')}</p>
              {m.rejectionReason && <p className="text-xs text-red-600">{m.rejectionReason}</p>}
            </div>
            <div className="flex gap-2 items-center">
              {m.status === 'approved' && m.membershipRole === 'local_admin' && (
                <Link to={`/neighborhoods/manage/${m.neighborhood._id}`} className="text-sm font-semibold text-blue-700">Manage</Link>
              )}
              {['pending', 'approved'].includes(m.status) && (
                <Button size="sm" variant="outline" onClick={() => leave(m.neighborhood._id)}>Leave</Button>
              )}
            </div>
          </div>
        ))}
        {notes.length > 0 && <h3 className="font-bold pt-4">Notifications</h3>}
        {notes.some((n) => !n.isRead) && (
          <Button size="sm" variant="outline" onClick={markRead}>Mark all as read</Button>
        )}
        {notes.map((n) => (
          <p key={n._id} className={`text-sm border border-slate-200 rounded-lg px-3 py-2 ${n.isRead ? 'bg-white' : 'bg-blue-50 font-semibold'}`}>{n.title}: {n.message}
            {n.relatedListing && (
              <Link to={`/marketplace/listings/${n.relatedListing}`} className="ml-2 text-blue-700 underline">View listing</Link>
            )}
            {n.relatedConversation && (
              <Link to={`/chat/${n.relatedConversation}`} className="ml-2 text-blue-700 underline">Open chat</Link>
            )}</p>
        ))}
      </div>
    </div>
  );
}