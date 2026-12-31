import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import Pager from '../neighborhood/Pager';
import { label } from './ListingCard';
import {
  moderateListing, moderationListings, moderationReports, reviewReport
} from '../../services/marketplaceService';

const input = 'border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white min-w-0';
const FILTERS = {
  reports: ['pending', 'reviewing', 'resolved', 'dismissed'],
  listings: ['active', 'paused', 'sold', 'removed']
};

// Without neighborhoodId a main admin sees every neighborhood
export default function MarketplaceModeration({ neighborhoodId }) {
  const [view, setView] = useState('reports');
  const [query, setQuery] = useState({ status: 'pending', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let ignore = false;
    setResult(null);
    setError('');
    const load = view === 'reports' ? moderationReports : moderationListings;
    load({ ...query, neighborhood: neighborhoodId })
      .then((r) => { if (!ignore) setResult({ ...r, view }); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [view, query, neighborhoodId, reload]);

  const open = (next) => {
    setView(next);
    setQuery({ status: next === 'reports' ? 'pending' : '', page: 1 });
  };

  const act = async (send, id, action) => {
    const note = (notes[id] || '').trim();
    if (action === 'remove' && !note) return toast.error('Write the reason for removal first');
    try {
      await send(id, { action, note });
      toast.success('Done');
      setReload((n) => n + 1);
    } catch (e) {
      toast.error(e.message);
    }
  };

  const noteBox = (id) => (
    <input aria-label="Reason or note" placeholder="Reason or note" maxLength="500" className={`${input} w-full`}
      value={notes[id] || ''} onChange={(e) => setNotes({ ...notes, [id]: e.target.value })} />
  );
  const button = (text, onClick, variant = 'outline') => (
    <Button size="sm" variant={variant} onClick={onClick}>{text}</Button>
  );
  const listingLink = (item, title) => (
    <Link to={`/marketplace/listings/${item}`} className="font-semibold text-blue-700 break-words">{title}</Link>
  );

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <h2 className="font-bold">Marketplace moderation</h2>
      <div className="flex flex-wrap gap-2">
        {button('Reports', () => open('reports'), view === 'reports' ? 'primary' : 'outline')}
        {button('Listings', () => open('listings'), view === 'listings' ? 'primary' : 'outline')}
        <select aria-label="Status" className={input} value={query.status}
          onChange={(e) => setQuery({ status: e.target.value, page: 1 })}>
          <option value="">All statuses</option>
          {FILTERS[view].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!result && !error && <div className="h-24 rounded-xl bg-slate-100 animate-pulse" aria-label="Loading" />}
      {result?.data.length === 0 && <p className="text-sm text-slate-500">Nothing to review.</p>}

      {result?.view === 'reports' && result.data.map((r) => (
        <div key={r._id} className="border border-slate-200 rounded-xl p-3 text-sm space-y-2">
          {r.listing ? listingLink(r.listing._id, r.listing.title) : <p className="font-semibold">{r.titleSnapshot}</p>}
          <p>{label(r.reason)}, {label(r.status)}</p>
          {r.details && <p className="text-slate-600 break-words">{r.details}</p>}
          <p className="text-xs text-slate-500">
            Seller: {r.seller?.name}. Reported by: {r.reporter?.name}. {r.neighborhood?.name}
          </p>
          {r.history.map((h, i) => (
            <p key={i} className="text-xs text-slate-500">{new Date(h.at).toLocaleString()}: {label(h.action)} {h.note}</p>
          ))}
          {['pending', 'reviewing'].includes(r.status) && (
            <>
              {noteBox(r._id)}
              <div className="flex flex-wrap gap-2">
                {r.status === 'pending' && button('Start review', () => act(reviewReport, r._id, 'review'))}
                {button('Remove listing', () => act(reviewReport, r._id, 'remove'), 'secondary')}
                {button('Resolve', () => act(reviewReport, r._id, 'resolve'))}
                {button('Dismiss', () => act(reviewReport, r._id, 'dismiss'), 'ghost')}
              </div>
            </>
          )}
        </div>
      ))}

      {result?.view === 'listings' && result.data.map((l) => (
        <div key={l._id} className="border border-slate-200 rounded-xl p-3 text-sm space-y-2">
          {listingLink(l._id, l.title)}
          <p className="text-xs text-slate-500">
            {label(l.type)}, {label(l.status)}. {l.owner?.name}. {l.neighborhood?.name}
          </p>
          {l.moderationHistory?.map((h, i) => (
            <p key={i} className="text-xs text-slate-500">{new Date(h.at).toLocaleString()}: {label(h.action)} {h.note}</p>
          ))}
          {l.removedByRole !== 'owner' && (
            <>
              {noteBox(l._id)}
              {l.status === 'removed'
                ? button('Restore', () => act(moderateListing, l._id, 'restore'), 'success')
                : button('Remove listing', () => act(moderateListing, l._id, 'remove'), 'secondary')}
            </>
          )}
        </div>
      ))}
      <Pager pagination={result?.pagination} onChange={(page) => setQuery({ ...query, page })} />
    </section>
  );
}