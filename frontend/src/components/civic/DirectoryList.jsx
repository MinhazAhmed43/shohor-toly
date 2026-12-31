// FILE: frontend/src/components/civic/DirectoryList.jsx (NEW)
import { useEffect, useState } from 'react';
import { listRecords } from '../../services/civicService';
import PageHeader from '../common/PageHeader';
import EmptyState from '../common/EmptyState';

const inputClass = 'w-full sm:w-auto px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white';

export default function DirectoryList({ resource, title, subtitle, breadcrumb, categories, whenFilter, renderCard, action, children }) {
  const [filters, setFilters] = useState({ search: '', category: 'all', when: whenFilter ? 'upcoming' : undefined, page: 1 });
  const [result, setResult] = useState({ loading: true, error: '', data: [], pages: 1 });
  const [attempt, setAttempt] = useState(0);
  const change = (key, value) => setFilters((f) => ({ ...f, page: 1, [key]: value }));

  useEffect(() => {
    const controller = new AbortController();
    setResult((r) => ({ ...r, loading: true, error: '' }));
    const timer = setTimeout(async () => {
      try {
        const res = await listRecords(resource, filters, controller.signal);
        setResult({ loading: false, error: '', data: res.data, pages: res.pagination.pages });
      } catch {
        if (!controller.signal.aborted) {
          setResult({ loading: false, error: 'Could not load the list. Check your connection and try again.', data: [], pages: 1 });
        }
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [resource, filters, attempt]);

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} breadcrumb={breadcrumb} action={action} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {children}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <input aria-label="Search" placeholder="Search..." value={filters.search}
            onChange={(e) => change('search', e.target.value)} className={inputClass} />
          <select aria-label="Category" value={filters.category}
            onChange={(e) => change('category', e.target.value)} className={inputClass}>
            <option value="all">All categories</option>
            {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          {whenFilter && (
            <select aria-label="Time" value={filters.when} onChange={(e) => change('when', e.target.value)} className={inputClass}>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="past">Past</option>
              <option value="all">All</option>
            </select>
          )}
        </div>

        {result.loading && <p className="text-sm text-slate-500" role="status">Loading...</p>}
        {result.error && (
          <EmptyState title="Something went wrong" description={result.error}
            actionLabel="Try again" onAction={() => setAttempt((n) => n + 1)} />
        )}
        {!result.loading && !result.error && result.data.length === 0 && (
          <EmptyState title="Nothing here yet" description="No records match your search or filter." />
        )}
        {!result.loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">{result.data.map(renderCard)}</div>
        )}

        {result.pages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-6 text-sm">
            <button disabled={filters.page <= 1} className="disabled:opacity-40 cursor-pointer"
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Previous</button>
            <span>Page {filters.page} of {result.pages}</span>
            <button disabled={filters.page >= result.pages} className="disabled:opacity-40 cursor-pointer"
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}