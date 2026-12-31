import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ListingCard from './ListingCard';
import { listListings } from '../../services/marketplaceService';

const grid = 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';

export default function LatestListings() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setItems(null);
    listListings({ limit: 8, sort: 'newest' })
      .then((res) => setItems(res.data))
      .catch(() => setError(true));
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-xl font-bold text-slate-900">Latest Marketplace Listings</h2>
        <Link to="/marketplace" className="shrink-0 text-sm font-semibold text-[#2563EB] inline-flex items-center gap-1">
          View All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
      {error ? (
        <p className="text-sm text-red-600">
          Could not load listings. <button onClick={load} className="underline font-semibold">Try again</button>
        </p>
      ) : !items ? (
        <div className={grid} aria-label="Loading listings">
          {[1, 2, 3, 4].map((n) => <div key={n} className="h-56 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : !items.length ? (
        <p className="text-sm text-slate-500 bg-white border border-slate-200 rounded-2xl p-6 text-center">
          No active listings yet.
        </p>
      ) : (
        <div className={grid}>
          {items.map((item) => <ListingCard key={item._id} item={item} showSeller />)}
        </div>
      )}
    </section>
  );
}