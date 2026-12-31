import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import Pager from '../components/neighborhood/Pager';
import ListingCard from '../components/marketplace/ListingCard';
import ListingFilters from '../components/marketplace/ListingFilters';
import { getOptions, listListings } from '../services/marketplaceService';
import { listNeighborhoods } from '../services/neighborhoodService';

const TABS = [
  { id: 'all', name: 'All', type: '' },
  { id: 'buy', name: 'Buy & Sell', type: 'sell' },
  { id: 'rent', name: 'Rent & Exchange', type: 'rent,exchange' },
  { id: 'services', name: 'Local Services', type: 'service' }
];
const EMPTY = {
  search: '', category: '', neighborhood: '', condition: '',
  minPrice: '', maxPrice: '', sort: 'newest', page: 1
};

export default function MarketplacePage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === params.get('tab')) || TABS[0];
  const [filters, setFilters] = useState(() => ({
    ...EMPTY,
    neighborhood: params.get('neighborhood') || '',
    category: params.get('category') || '',
    search: params.get('search') || ''
  }));
  const [options, setOptions] = useState(null);
  const [neighborhoods, setNeighborhoods] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  // The filters still work without these lists, so failures stay quiet
  useEffect(() => {
    getOptions().then((r) => setOptions(r.data)).catch(() => {});
    listNeighborhoods({ limit: 50 }).then((r) => setNeighborhoods(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    let ignore = false;
    setResult(null);
    setError('');
    const timer = setTimeout(() => {
      const query = Object.fromEntries(Object.entries({ ...filters, type: tab.type }).filter(([, v]) => v !== ''));
      listListings(query)
        .then((r) => { if (!ignore) setResult(r); })
        .catch((e) => { if (!ignore) setError(e.message); });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [filters, tab.type, retry]);

  const openTab = (id) => {
    setFilters(EMPTY);
    setParams(id === 'all' ? {} : { tab: id });
  };

  return (
    <div>
      <PageHeader title="Marketplace" breadcrumb="Marketplace"
        subtitle="Buy, sell, rent, exchange and find services near you."
        action={(
          <div className="flex gap-4 text-sm font-semibold text-blue-700">
            <Link to="/marketplace/my-listings">My Listings</Link>
            <Link to="/marketplace/new">Create listing</Link>
          </div>
        )} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {TABS.map((t) => (
            <Button key={t.id} size="sm" className="shrink-0" aria-pressed={t.id === tab.id}
              variant={t.id === tab.id ? 'primary' : 'outline'} onClick={() => openTab(t.id)}>
              {t.name}
            </Button>
          ))}
        </div>
        <ListingFilters tab={tab.id} filters={filters} options={options}
          neighborhoods={neighborhoods} onChange={setFilters} />

        {error && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-red-600">{error}</p>
            <Button size="sm" variant="outline" onClick={() => setRetry(retry + 1)}>Try again</Button>
          </div>
        )}
        {!result && !error && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3" aria-label="Loading">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-52 rounded-2xl bg-slate-100 animate-pulse" />)}
          </div>
        )}
        {result?.data.length === 0 && (
          <EmptyState title="No listings found" description="Change the search or clear the filters."
            actionLabel="Clear filters" onAction={() => setFilters(EMPTY)} />
        )}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {result?.data.map((item) => <ListingCard key={item._id} item={item} />)}
        </div>
        <Pager pagination={result?.pagination} onChange={(page) => setFilters({ ...filters, page })} />
      </div>
    </div>
  );
}