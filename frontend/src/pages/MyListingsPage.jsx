import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import Pager from '../components/neighborhood/Pager';
import { label, priceText } from '../components/marketplace/ListingCard';
import { deleteListing, myListings, setListingStatus } from '../services/marketplaceService';

export default function MyListingsPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [confirmId, setConfirmId] = useState('');

  useEffect(() => {
    let ignore = false;
    myListings({ page })
      .then((r) => { if (!ignore) { setResult(r); setError(''); } })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [page, reload]);

  const run = async (action, done) => {
    try {
      await action();
      toast.success(done);
      setReload((n) => n + 1);
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <div>
      <PageHeader title="My Listings" breadcrumb="My Listings"
        action={<Link to="/marketplace/new" className="text-sm font-semibold text-blue-700">Create listing</Link>} />
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-3">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!result && !error && <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" aria-label="Loading" />}
        {result?.data.length === 0 && <EmptyState title="No listings yet" description="Create your first listing." />}
        {result?.data.map((item) => (
          <div key={item._id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <Link to={`/marketplace/listings/${item._id}`} className="font-semibold text-slate-900">{item.title}</Link>
            <p className="text-xs text-slate-500">{priceText(item)}, {label(item.status)}</p>
            {item.status === 'removed'
              ? <p className="text-xs text-red-600">Removed by a moderator.</p>
              : (
                <div className="flex flex-wrap gap-2">
                  <Link to={`/marketplace/edit/${item._id}`} className="text-xs font-semibold text-blue-700 py-1.5">Edit</Link>
                  <Button size="sm" variant="outline"
                    onClick={() => run(() => setListingStatus(item._id, item.status === 'active' ? 'paused' : 'active'), 'Status updated')}>
                    {item.status === 'active' ? 'Pause' : 'Reactivate'}
                  </Button>
                  {['sell', 'exchange'].includes(item.type) && item.status !== 'sold' && (
                    <Button size="sm" variant="success" onClick={() => run(() => setListingStatus(item._id, 'sold'), 'Marked as sold')}>Mark as Sold</Button>
                  )}
                  <Button size="sm" variant="ghost"
                    onClick={() => (confirmId === item._id ? run(() => deleteListing(item._id), 'Listing deleted') : setConfirmId(item._id))}>
                    {confirmId === item._id ? 'Confirm delete' : 'Delete'}
                  </Button>
                </div>
              )}
          </div>
        ))}
        <Pager pagination={result?.pagination} onChange={setPage} />
      </div>
    </div>
  );
}