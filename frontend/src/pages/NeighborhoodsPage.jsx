import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import Pager from '../components/neighborhood/Pager';
import { listNeighborhoods } from '../services/neighborhoodService';

const input = 'border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';

export default function NeighborhoodsPage() {
  const [query, setQuery] = useState({ search: '', ward: '', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    const timer = setTimeout(() => {
      listNeighborhoods(query)
        .then((r) => { if (!ignore) { setResult(r); setError(''); } })
        .catch((e) => { if (!ignore) setError(e.message); });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [query]);

  return (
    <div>
      <PageHeader title="Neighborhoods" subtitle="Find and join your neighborhood community." breadcrumb="Neighborhoods"
        action={<Link to="/my-neighborhoods" className="text-sm font-semibold text-blue-700">My Neighborhoods</Link>} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-2">
          <input aria-label="Search by name" placeholder="Search by name" className={`${input} flex-1`}
            value={query.search} onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })} />
          <input aria-label="Ward" placeholder="Ward" className={input}
            value={query.ward} onChange={(e) => setQuery({ ...query, ward: e.target.value, page: 1 })} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!result && !error && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" aria-label="Loading">
            {[1, 2, 3].map((i) => <div key={i} className="h-36 rounded-2xl bg-slate-100 animate-pulse" />)}
          </div>
        )}
        {result?.data.length === 0 && <p className="text-sm text-slate-500">No neighborhoods found.</p>}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {result?.data.map((n) => (
            <Link key={n._id} to={`/neighborhoods/${n.slug}`} className="bg-white border border-slate-200 rounded-2xl p-4 hover:shadow-md">
              <h3 className="font-bold text-slate-900">{n.name}</h3>
              <p className="text-xs text-slate-500">Ward {n.ward}{n.area && ` · ${n.area.name}`}</p>
              <p className="text-sm text-slate-600 mt-2 line-clamp-3">{n.description}</p>
              <div className="flex items-center justify-between mt-3 text-xs">
                <span className="text-slate-500">{n.verifiedMembers} verified members · {n.status}</span>
                <span className="font-semibold text-blue-700">View Community →</span>
              </div>
            </Link>
          ))}
        </div>
        <Pager pagination={result?.pagination} onChange={(page) => setQuery({ ...query, page })} />
      </div>
    </div>
  );
}