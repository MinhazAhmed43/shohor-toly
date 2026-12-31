import { label } from './ListingCard';

const input = 'border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white min-w-0';

export default function ListingFilters({ tab, filters, options, neighborhoods, onChange }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value, page: 1 });
  const products = options?.productCategories || [];
  const services = options?.serviceCategories || [];
  const categories = tab === 'services' ? services : tab === 'all' ? [...products, ...services] : products;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-6 gap-2">
      <input aria-label="Search by name" placeholder="Search by name" className={`${input} col-span-2`}
        value={filters.search} onChange={set('search')} />
      <select aria-label="Category" className={input} value={filters.category} onChange={set('category')}>
        <option value="">All categories</option>
        {categories.map((c) => <option key={c} value={c}>{label(c)}</option>)}
      </select>
      <select aria-label="Neighborhood" className={input} value={filters.neighborhood} onChange={set('neighborhood')}>
        <option value="">All neighborhoods</option>
        {neighborhoods.map((n) => <option key={n._id} value={n._id}>{n.name}</option>)}
      </select>
      {tab !== 'services' && (
        <select aria-label="Condition" className={input} value={filters.condition} onChange={set('condition')}>
          <option value="">Any condition</option>
          <option value="new">New</option>
          <option value="used">Used</option>
        </select>
      )}
      <select aria-label="Sort" className={input} value={filters.sort} onChange={set('sort')}>
        <option value="newest">Newest first</option>
        <option value="price_low">Price: low to high</option>
        <option value="price_high">Price: high to low</option>
      </select>
      <input type="number" min="0" aria-label="Minimum price" placeholder="Min ৳" className={input}
        value={filters.minPrice} onChange={set('minPrice')} />
      <input type="number" min="0" aria-label="Maximum price" placeholder="Max ৳" className={input}
        value={filters.maxPrice} onChange={set('maxPrice')} />
    </div>
  );
}