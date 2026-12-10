
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Search,
  Flame,
  Sparkles,
  MapPin,
  RotateCcw,
  Tag,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NARAYANGANJ_AREAS } from '../utils/mockData';
import { OFFER_TYPES, fetchOffersFromApi, filterOffers } from '../services/offerService';
import PageHeader from '../components/common/PageHeader';
import OfferCard from '../components/business/OfferCard';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';

export default function DealsPage() {
  const { selectedArea, setSelectedArea } = useApp();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [offerType, setOfferType] = useState('all');
  const [section, setSection] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const [activeOffers, setActiveOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const loadOffers = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetchOffersFromApi({ status: 'active', limit: 50 });
      setActiveOffers(res.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load offers from server.');
      setActiveOffers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOffers();
  }, [loadOffers]);

  const featuredOffers = useMemo(
    () => activeOffers.filter((offer) => offer.isFeatured),
    [activeOffers]
  );

  const filteredOffers = useMemo(
    () =>
      filterOffers(activeOffers, {
        search: debouncedSearch,
        area: selectedArea,
        offerType,
        section,
        sortBy
      }),
    [activeOffers, debouncedSearch, selectedArea, offerType, section, sortBy]
  );

  const resetFilters = () => {
    setSearch('');
    setOfferType('all');
    setSection('all');
    setSortBy('featured');
    setSelectedArea('All Narayanganj');
  };

  const isFiltering =
    Boolean(search) ||
    offerType !== 'all' ||
    section !== 'all' ||
    selectedArea !== 'All Narayanganj';

  return (
    <div>
      <PageHeader
        title="Deals & Discount Offers"
        subtitle="Explore approved and currently active local deals, coupons and combos across Narayanganj."
        breadcrumb="Deals & Offers"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
            <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />
            <p className="text-sm font-medium text-slate-600">
              Loading active offers from the database...
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 rounded-2xl border border-red-200 p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
            <h3 className="font-bold text-base text-red-800">Backend Connection Issue</h3>
            <p className="text-xs sm:text-sm text-red-700">{error}</p>
            <Button size="sm" onClick={loadOffers}>
              Retry Connection
            </Button>
          </div>
        ) : (
          <>
            {!isFiltering && featuredOffers.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles className="w-5 h-5 text-[#F59E0B]" />
                  <h2 className="text-lg sm:text-xl font-bold text-[#1E293B]">
                    Featured Local Deals
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {featuredOffers.slice(0, 4).map((offer) => (
                    <OfferCard key={offer.id} offer={offer} />
                  ))}
                </div>
              </section>
            )}

            <section className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: `All Active Offers (${activeOffers.length})`, icon: Tag },
                    { id: 'featured', label: 'Featured Deals', icon: Sparkles },
                    { id: 'expiring', label: 'Expiring Soon', icon: Flame }
                  ].map((tab) => {
                    const Icon = tab.icon;

                    return (
                      <button
                        key={tab.id}
                        onClick={() => setSection(tab.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer transition ${
                          section === tab.id
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                {selectedArea !== 'All Narayanganj' && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] bg-green-50 px-3 py-1.5 rounded-lg border border-green-200">
                    <MapPin className="w-3.5 h-3.5" />
                    Nearby Offers: {selectedArea}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search offer, shop, or coupon..."
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                <select
                  value={selectedArea}
                  onChange={(e) => setSelectedArea(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  {NARAYANGANJ_AREAS.map((area) => (
                    <option key={area} value={area}>
                      {area === 'All Narayanganj' ? 'All Areas (Narayanganj)' : `Nearby: ${area}`}
                    </option>
                  ))}
                </select>

                <select
                  value={offerType}
                  onChange={(e) => setOfferType(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="all">All Offer Types</option>
                  {OFFER_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
                >
                  <option value="featured">Sort: Featured First</option>
                  <option value="expiry">Sort: Expiring Soonest</option>
                  <option value="price-low">Sort: Lowest Deal Price</option>
                </select>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  Showing <strong>{filteredOffers.length}</strong> active database offers
                </span>

                {isFiltering && (
                  <button
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset Filters
                  </button>
                )}
              </div>
            </section>

            <section>
              <h2 className="text-lg font-bold text-[#1E293B] mb-4">
                {isFiltering ? 'Filtered Offers' : 'All Active Offers'}
              </h2>

              {filteredOffers.length === 0 ? (
                <EmptyState
                  title={
                    activeOffers.length === 0
                      ? 'No active offers right now'
                      : 'No active offers match your filter'
                  }
                  description={
                    activeOffers.length === 0
                      ? 'Approved offers will appear here when merchants publish valid deals.'
                      : 'Try clearing your area or offer-type filters.'
                  }
                  actionLabel={isFiltering ? 'Show All Active Offers' : undefined}
                  onAction={isFiltering ? resetFilters : undefined}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {filteredOffers.map((offer) => (
                    <OfferCard key={offer.id} offer={offer} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
