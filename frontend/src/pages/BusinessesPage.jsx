
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  PlusCircle,
  LayoutGrid,
  List,
  Tag,
  RotateCcw,
  SlidersHorizontal,
  Loader2,
  AlertCircle
} from 'lucide-react';

import { useApp } from '../context/AppContext';

import {
  NARAYANGANJ_AREAS,
  MOCK_BUSINESSES
} from '../utils/mockData';

import {
  BUSINESS_CATEGORIES,
  fetchBusinessesFromApi,
  filterBusinesses
} from '../services/businessService';

import { fetchOffersFromApi } from '../services/offerService';

import PageHeader from '../components/common/PageHeader';
import BusinessCard from '../components/business/BusinessCard';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';

const PAGE_SIZE = 6;

// Demo category mapping
const DEMO_CATEGORY_MAP = {
  food: 'food-dining',
  fashion: 'fashion-clothing',
  health: 'health-pharmacy',
  pharmacy: 'health-pharmacy',
  services: 'home-services',
  parks: 'other-local',
  shopping: 'shopping'
};

export default function BusinessesPage() {
  const { selectedArea, setSelectedArea } = useApp();

  // Search and Filter States
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [subcategory, setSubcategory] = useState('all');
  const [activeOffersOnly, setActiveOffersOnly] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Backend Data States
  const [allBusinesses, setAllBusinesses] = useState([]);
  const [activeOffers, setActiveOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Prepare Demo Businesses
  const demoBusinesses = useMemo(() => {
    return MOCK_BUSINESSES.map((biz) => ({
      ...biz,
      id: biz.id,
      categoryId:
        DEMO_CATEGORY_MAP[biz.categoryId] || 'other-local',
      coverImage: biz.cover || biz.coverImage,
      logo: biz.logo,
      reviewCount: biz.reviewsCount || 0,
      verificationStatus: 'Demo',
      isActive: true,
      createdAt: biz.createdAt || new Date().toISOString(),
      isDemo: true
    }));
  }, []);

  // Debounce Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 250);

    return () => clearTimeout(timer);
  }, [search]);

  // Load Businesses and Offers
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // 1. Load Real Businesses
      let apiBusinesses = [];

      try {
        const bizRes = await fetchBusinessesFromApi({
          limit: 50
        });

        apiBusinesses = Array.isArray(bizRes?.items)
          ? bizRes.items
          : [];

      } catch (businessError) {
        console.warn(
          'Business API unavailable. Showing demo records.',
          businessError
        );
      }

      // 2. Combine Demo Businesses and Real Businesses
      const combinedBusinesses = [
        ...demoBusinesses.filter(
          (demo) =>
            !apiBusinesses.some(
              (real) => real.id === demo.id
            )
        ),
        ...apiBusinesses
      ];

      setAllBusinesses(combinedBusinesses);

      // 3. Load Active Offers Separately
      try {
        const offerRes = await fetchOffersFromApi({
          status: 'active',
          limit: 50
        });

        setActiveOffers(
          Array.isArray(offerRes?.items)
            ? offerRes.items
            : []
        );

      } catch (offerError) {
        console.warn(
          'Offers API unavailable.',
          offerError
        );

        setActiveOffers([]);
      }

    } catch (err) {
      console.error('Business loading error:', err);

      setError(
        err.message || 'Failed to load businesses.'
      );

    } finally {
      setLoading(false);
    }
  }, [demoBusinesses]);

  // Initial Data Loading
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Category Change
  const handleCategoryChange = (newCatId) => {
    setCategoryId(newCatId);
    setSubcategory('all');
    setVisibleCount(PAGE_SIZE);
  };

  // Count Active Offers Per Business
  const offerCountByBusiness = useMemo(() => {
    const counts = {};

    activeOffers.forEach((offer) => {
      if (offer.businessId) {
        counts[offer.businessId] =
          (counts[offer.businessId] || 0) + 1;
      }
    });

    return counts;
  }, [activeOffers]);

  const offerBusinessIds = useMemo(
    () => new Set(Object.keys(offerCountByBusiness)),
    [offerCountByBusiness]
  );

  // Selected Category
  const selectedCategoryObj = BUSINESS_CATEGORIES.find(
    (category) => category.id === categoryId
  );

  // Filter Businesses
  const filteredBusinesses = useMemo(
    () =>
      filterBusinesses(allBusinesses, {
        search: debouncedSearch,
        categoryId,
        subcategory,
        area: selectedArea,
        activeOffersOnly,
        offerBusinessIds,
        sortBy
      }),
    [
      allBusinesses,
      debouncedSearch,
      categoryId,
      subcategory,
      selectedArea,
      activeOffersOnly,
      offerBusinessIds,
      sortBy
    ]
  );

  // Pagination
  const displayedBusinesses = filteredBusinesses.slice(
    0,
    visibleCount
  );

  const hasMore =
    visibleCount < filteredBusinesses.length;

  // Reset All Filters
  const resetFilters = () => {
    setSearch('');
    setCategoryId('all');
    setSubcategory('all');
    setActiveOffersOnly(false);
    setSortBy('newest');
    setSelectedArea('All Narayanganj');
    setVisibleCount(PAGE_SIZE);
  };

  return (
    <div>

      {/* Page Header */}
      <PageHeader
        title="Narayanganj Business Directory"
        subtitle="Discover local shops, restaurants, clinics and services around Narayanganj."
        breadcrumb="Businesses"
        action={
          <Link to="/merchant/register">
            <Button size="sm">
              <PlusCircle className="w-4 h-4" />
              Register Business
            </Button>
          </Link>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">

        {/* Search and Filter Panel */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs mb-6 space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">

            {/* Search */}
            <div className="relative lg:col-span-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder="Search name, category, area, or service..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            {/* Area Filter */}
            <div className="lg:col-span-2">
              <select
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                {NARAYANGANJ_AREAS.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            {/* Sorting */}
            <div className="lg:col-span-2 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white"
              >
                <option value="newest">
                  Sort: Recently Added
                </option>

                <option value="offers">
                  Sort: Active Offers First
                </option>

                <option value="name-asc">
                  Sort: Name (A–Z)
                </option>

                <option value="name-desc">
                  Sort: Name (Z–A)
                </option>
              </select>
            </div>

            {/* Active Offers Filter */}
            <div className="lg:col-span-2">
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-amber-50/60 text-xs font-semibold text-amber-800 cursor-pointer">

                <input
                  type="checkbox"
                  checked={activeOffersOnly}
                  onChange={(e) =>
                    setActiveOffersOnly(e.target.checked)
                  }
                  className="accent-[#F59E0B]"
                />

                <Tag className="w-3.5 h-3.5 text-[#F59E0B]" />

                <span>Active Offers Only</span>
              </label>
            </div>

            {/* Grid / List View */}
            <div className="lg:col-span-2 flex items-center justify-end gap-1.5">

              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-xl border cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                    : 'border-slate-200 text-slate-500'
                }`}
                title="Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>

              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-xl border cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                    : 'border-slate-200 text-slate-500'
                }`}
                title="List View"
              >
                <List className="w-4 h-4" />
              </button>

            </div>
          </div>

          {/* Main Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-2 border-t border-slate-100">

            <button
              onClick={() => handleCategoryChange('all')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
                categoryId === 'all'
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Categories ({allBusinesses.length})
            </button>

            {BUSINESS_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 cursor-pointer transition ${
                  categoryId === cat.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}

          </div>

          {/* Subcategories */}
          {selectedCategoryObj && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">

              <span className="text-xs font-semibold text-slate-500 mr-1">
                Subcategory:
              </span>

              <button
                onClick={() => setSubcategory('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                  subcategory === 'all'
                    ? 'bg-blue-100 text-[#2563EB]'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                All {selectedCategoryObj.name}
              </button>

              {selectedCategoryObj.subcategories.map((sub) => (
                <button
                  key={sub}
                  onClick={() => setSubcategory(sub)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    subcategory === sub
                      ? 'bg-blue-100 text-[#2563EB]'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {sub}
                </button>
              ))}

            </div>
          )}

          {/* Result Count */}
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">

            <span>
              Showing <strong>{displayedBusinesses.length}</strong> of{' '}
              <strong>{filteredBusinesses.length}</strong> businesses
            </span>

            {(search ||
              categoryId !== 'all' ||
              subcategory !== 'all' ||
              activeOffersOnly ||
              selectedArea !== 'All Narayanganj') && (
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Clear All Filters
              </button>
            )}

          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">

            <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />

            <p className="text-sm font-medium text-slate-600">
              Loading businesses...
            </p>

          </div>

        ) : error ? (

          /* Error State */
          <div className="bg-red-50 rounded-2xl border border-red-200 p-8 text-center space-y-3">

            <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />

            <h3 className="font-bold text-base text-red-800">
              Business Loading Issue
            </h3>

            <p className="text-xs sm:text-sm text-red-700 max-w-md mx-auto">
              {error}
            </p>

            <Button size="sm" onClick={loadData}>
              Retry Connection
            </Button>

          </div>

        ) : displayedBusinesses.length === 0 ? (

          /* Empty State */
          <EmptyState
            title="No matching businesses found"
            description="Try adjusting your category, subcategory, area, or search keyword."
            actionLabel="Reset Filters"
            onAction={resetFilters}
          />

        ) : (

          /* Business Results */
          <>
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
                  : 'space-y-4 max-w-4xl'
              }
            >

              {displayedBusinesses.map((biz) => (
                <BusinessCard
                  key={biz.id}
                  business={biz}
                  activeOfferCount={
                    offerCountByBusiness[biz.id] || 0
                  }
                  viewMode={viewMode}
                />
              ))}

            </div>

            {/* Load More */}
            {hasMore && (
              <div className="text-center mt-8">

                <Button
                  variant="outline"
                  onClick={() =>
                    setVisibleCount((prev) => prev + PAGE_SIZE)
                  }
                >
                  Load More Businesses (
                  {filteredBusinesses.length - visibleCount} remaining)
                </Button>

              </div>
            )}

          </>
        )}

      </div>
    </div>
  );
}
