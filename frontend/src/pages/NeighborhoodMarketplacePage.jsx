import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import Pager from '../components/neighborhood/Pager';
import ListingCard, { label } from '../components/marketplace/ListingCard';
import { Tabs, input } from '../components/community/shared';
import { useAuth } from '../context/AuthContext';
import { getNeighborhood, myMembership } from '../services/neighborhoodService';
import { getOptions, listListings } from '../services/marketplaceService';

const TYPES = [
  { id: 'all', name: 'All', type: '' },
  { id: 'buy', name: 'Buy & Sell', type: 'sell' },
  { id: 'rent', name: 'Rent & Exchange', type: 'rent,exchange' },
  { id: 'services', name: 'Local Services', type: 'service' }
];
const START = { tab: TYPES[0], category: '', search: '', page: 1 };
const grid = 'grid grid-cols-2 md:grid-cols-3 gap-4';

export default function NeighborhoodMarketplacePage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const [hood, setHood] = useState(null);
  const [isMember, setIsMember] = useState(false);
  const [options, setOptions] = useState(null);
  const [filters, setFilters] = useState(START);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let ignore = false;
    setHood(null);
    setIsMember(false);
    setFilters(START);
    getNeighborhood(slug)
      .then(({ data }) => {
        if (ignore) return;
        setHood(data);
        if (isAuthenticated) {
          myMembership(data._id)
            .then((r) => { if (!ignore) setIsMember(r.data?.status === 'approved'); })
            .catch(() => {});
        }
      })
      .catch((e) => { if (!ignore) setError(e.message); });
    getOptions().then((r) => { if (!ignore) setOptions(r.data); }).catch(() => {});
    return () => { ignore = true; };
  }, [slug, isAuthenticated, retry]);

  useEffect(() => {
    if (!hood) return undefined;
    let ignore = false;
    setResult(null);
    setError('');
    const timer = setTimeout(() => {
      const { tab, category, search, page } = filters;
      const query = Object.fromEntries(Object.entries(
        { neighborhood: hood._id, type: tab.type, category, search, page, limit: 12 }
      ).filter(([, v]) => v !== ''));
      listListings(query)
        .then((r) => { if (!ignore) setResult(r); })
        .catch((e) => { if (!ignore) setError(e.message); });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [hood, filters, retry]);

  const set = (change) => setFilters({ ...filters, page: 1, ...change });
  const { tab } = filters;
  const products = options?.productCategories || [];
  const services = options?.serviceCategories || [];
  const categories = tab.id === 'services' ? services : tab.id === 'all' ? [...new Set([...products, ...services])] : products;
  const viewAll = hood && `/marketplace?${new URLSearchParams({
    tab: tab.id, neighborhood: hood._id, category: filters.category, search: filters.search
  })}`;

  return (
    <div>
      <PageHeader title="Marketplace" subtitle={hood?.name || ''} breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {hood && (
          <div className="flex justify-between text-sm font-semibold text-blue-700">
            <Link to={viewAll}>View All</Link>
            {isMember && <Link to={`/marketplace/new?neighborhood=${hood._id}`}>+ Post a listing</Link>}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {TYPES.map((t) => (
            <button key={t.id} onClick={() => set({ tab: t, category: '' })}
              className={`px-3 py-1.5 rounded-lg text-sm ${t.id === tab.id ? 'bg-blue-600 text-white' : 'bg-slate-100'}`}>
              {t.name}
            </button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          <input aria-label="Search" placeholder="Search by name" className={input} value={filters.search}
            onChange={(e) => set({ search: e.target.value })} />
          <select aria-label="Category" className={input} value={filters.category}
            onChange={(e) => set({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </div>
        {error && (
          <p className="text-sm text-red-600">
            {error} <button className="underline" onClick={() => { setError(''); setRetry(retry + 1); }}>Try again</button>
          </p>
        )}
        {!result && !error && <div className="h-48 rounded-2xl bg-slate-100 animate-pulse" />}
        {result?.data.length === 0 && <p className="text-sm text-slate-500 text-center">No listings found here.</p>}
        <div className={grid}>
          {result?.data.map((item) => <ListingCard key={item._id} item={item} showSeller />)}
        </div>
        <Pager pagination={result?.pagination} onChange={(page) => setFilters({ ...filters, page })} />
      </div>
    </div>
  );
}