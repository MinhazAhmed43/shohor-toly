import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Info, Loader2, AlertTriangle } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import EmptyState from '../components/common/EmptyState';
import Button from '../components/common/Button';
import TransportCard from '../components/transport/TransportCard';
import SearchResultCard from '../components/transport/SearchResultCard';
import TransportSearchForm from '../components/transport/TransportSearchForm';
import TransportOverviewMap from '../components/transport/TransportOverviewMap';
import RouteStatusChip from '../components/transport/tracking/RouteStatusChip';
import useVisibilityPolling, { useNow } from '../hooks/useVisibilityPolling';
import { DEFAULT_THRESHOLDS, fetchStatusSummary } from '../services/trackingService';
import {
  TRANSPORT_TABS,
  TYPE_LABELS,
  fetchTransportMapData,
  fetchTransportRoutes,
  fetchTransportTypes,
  formatJourneyDate,
  getPrimaryLeg,
  searchTransportRoutes,
  todayISO,
  validateSearchInput
} from '../services/transportService';

const VALID_TYPES = TRANSPORT_TABS.map((tab) => tab.id);

export default function TransportPage() {
  // The search lives in the address bar (?from=...&to=...&type=...&date=...),
  // so the back button, refresh and shared links all keep the same search.
  const [searchParams, setSearchParams] = useSearchParams();
  const urlFrom = searchParams.get('from') || '';
  const urlTo = searchParams.get('to') || '';
  const rawType = searchParams.get('type') || 'all';
  const urlType = VALID_TYPES.includes(rawType) ? rawType : 'all';
  const urlDate = searchParams.get('date') || '';

  const [values, setValues] = useState({
    from: urlFrom,
    to: urlTo,
    type: urlType,
    date: urlDate || todayISO()
  });
  const [errors, setErrors] = useState({});
  const [nonce, setNonce] = useState(0); // changes when the user presses Search again

  const [result, setResult] = useState({
    loading: true,
    error: '',
    mode: 'browse',
    options: [],
    routes: [],
    meta: {}
  });

  const [typeCounts, setTypeCounts] = useState(null);

  // Overview map
  const [mapRoutes, setMapRoutes] = useState([]);
  const [mapError, setMapError] = useState('');
  const [selectedMapRouteId, setSelectedMapRouteId] = useState(null);

  // Keep the form in step with the address bar (for example after the back button)
  useEffect(() => {
    setValues((current) => ({
      from: urlFrom,
      to: urlTo,
      type: urlType,
      date: urlDate || current.date
    }));
    setErrors({});
  }, [urlFrom, urlTo, urlType, urlDate]);

  // Load the routes (search results, or all routes when From and To are empty)
  useEffect(() => {
    let cancelled = false;
    const isSearch = Boolean(urlFrom && urlTo);

    setResult((current) => ({ ...current, loading: true, error: '' }));

    const request = isSearch
      ? searchTransportRoutes({ from: urlFrom, to: urlTo, transportType: urlType, date: urlDate }).then(
          ({ options, meta }) => ({ mode: 'search', options, routes: [], meta })
        )
      : fetchTransportRoutes({ transportType: urlType, from: urlFrom, to: urlTo }).then((routes) => ({
          mode: 'browse',
          options: [],
          routes,
          meta: {}
        }));

    request
      .then((data) => {
        if (!cancelled) setResult({ loading: false, error: '', ...data });
      })
      .catch((err) => {
        if (!cancelled) {
          setResult({
            loading: false,
            error: err.message || 'Could not load transport routes. Please try again.',
            mode: isSearch ? 'search' : 'browse',
            options: [],
            routes: [],
            meta: {}
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [urlFrom, urlTo, urlType, urlDate, nonce]);

  // Number of routes of each type (shown on the type buttons)
  useEffect(() => {
    let cancelled = false;
    fetchTransportTypes()
      .then((types) => {
        if (!cancelled) setTypeCounts(Object.fromEntries(types.map((item) => [item.type, item.routeCount])));
      })
      .catch(() => {
        if (!cancelled) setTypeCounts(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Map data follows the selected transport type
  useEffect(() => {
    let cancelled = false;
    setMapError('');
    fetchTransportMapData({ transportType: urlType })
      .then((data) => {
        if (!cancelled) setMapRoutes(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setMapRoutes([]);
          setMapError(err.message || 'Could not load the route map.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [urlType]);

  const { loading, error, mode, options, routes, meta } = result;
  const isSearchMode = mode === 'search';
  const resultCount = isSearchMode ? options.length : routes.length;

  // The map shows only the routes that are in the results below it
  const visibleMapRoutes = useMemo(() => {
    const ids = new Set(
      isSearchMode
        ? options.map((option) => getPrimaryLeg(option)?.route._id)
        : routes.map((route) => route._id)
    );
    return mapRoutes.filter((route) => ids.has(route._id));
  }, [mapRoutes, options, routes, isSearchMode]);

  const mappableIds = useMemo(
    () => new Set(visibleMapRoutes.filter((route) => route.stops.length >= 2).map((route) => route._id)),
    [visibleMapRoutes]
  );

  const activeMapRouteId = visibleMapRoutes.some((route) => route._id === selectedMapRouteId)
    ? selectedMapRouteId
    : null;

  // Small status label on every result card (checked again every 30 seconds while the page is visible)
  const resultRouteIds = useMemo(() => {
    const ids = isSearchMode
      ? options.map((option) => getPrimaryLeg(option)?.route._id)
      : routes.map((route) => route._id);
    return ids.filter(Boolean).slice(0, 30);
  }, [isSearchMode, options, routes]);

  const summaryPolling = useVisibilityPolling(() => fetchStatusSummary(resultRouteIds), {
    intervalMs: 30000,
    enabled: resultRouteIds.length > 0 && !loading && !error,
    resetKey: resultRouteIds.join(',')
  });
  const clockNow = useNow(10000);
  const summaryByRoute = useMemo(
    () => new Map((summaryPolling.data?.summaries || []).map((summary) => [String(summary.routeId), summary])),
    [summaryPolling.data]
  );
  const summaryThresholds = summaryPolling.data?.thresholds || DEFAULT_THRESHOLDS;

  const statusChipFor = (routeId) => (
    <RouteStatusChip summary={summaryByRoute.get(String(routeId))} thresholds={summaryThresholds} now={clockNow} />
  );

  const showRouteOnMap = (routeId) => {
    setSelectedMapRouteId(routeId);
    document.getElementById('transport-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ---- form actions ----
  const applySearch = (next) => {
    const found = validateSearchInput(next);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const from = next.from.trim();
    const to = next.to.trim();
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (next.type !== 'all') params.set('type', next.type);
    if (from && to && next.date) params.set('date', next.date);

    setSearchParams(params);
    setNonce((count) => count + 1);
  };

  const handleChange = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    applySearch(values);
  };

  const handleTypeChange = (type) => {
    setValues((current) => ({ ...current, type }));
    const next = new URLSearchParams(searchParams);
    if (type === 'all') next.delete('type');
    else next.set('type', type);
    setSearchParams(next);
  };

  const handleSwap = () => {
    const swapped = { ...values, from: values.to, to: values.from };
    setValues(swapped);
    setErrors({});
    if (swapped.from.trim() && swapped.to.trim()) applySearch(swapped);
  };

  const handleReset = () => {
    setValues({ from: '', to: '', type: 'all', date: todayISO() });
    setErrors({});
    setSearchParams({});
    setNonce((count) => count + 1);
  };

  const hasFilters = Boolean(urlFrom || urlTo || urlType !== 'all' || values.from || values.to);

  // ---- texts ----
  const typeText = urlType === 'all' ? '' : `${TYPE_LABELS[urlType].toLowerCase()} `;
  let resultsTitle = 'Transport Routes';
  if (isSearchMode) resultsTitle = `Routes from ${urlFrom} to ${urlTo}`;

  let emptyTitle = 'No transport routes added yet';
  let emptyDescription = 'Routes will appear here as soon as the Shohor Toly team adds them.';
  if (isSearchMode) {
    emptyTitle = `No ${typeText}route found from ${urlFrom} to ${urlTo}`;
    emptyDescription =
      urlType === 'all'
        ? 'No added route travels from the first place to the second in that order. Check the spelling, try a nearby stop name, or search the opposite direction.'
        : `No ${TYPE_LABELS[urlType].toLowerCase()} route covers this trip. Try "All" to see other transport types, check the spelling, or search the opposite direction.`;
  } else if (urlFrom || urlTo || urlType !== 'all') {
    emptyTitle = 'No routes matched your search';
    emptyDescription = 'Try a different place name or choose another transport type.';
  }

  return (
    <div>
      <PageHeader
        title="Public Transport Hub"
        subtitle="Find Bus, Train & Launch routes between two places, with schedules and fares around Narayanganj."
        breadcrumb="Transport"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 mb-6 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            Schedules and fares are entered by the Shohor Toly team and can change. Please confirm with the
            operator before you travel.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#1E293B]">Do you run a bus, train or launch service?</p>
            <p className="text-xs text-slate-600">
              Send us your route, stops, schedule and fares. Once an admin approves it, it appears here.
            </p>
          </div>
          <Link
            to="/transport/request"
            className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 text-center shrink-0"
          >
            Request to Add Your Route
          </Link>
        </div>

        <TransportSearchForm
          values={values}
          errors={errors}
          loading={loading}
          typeCounts={typeCounts}
          hasFilters={hasFilters}
          onChange={handleChange}
          onTypeChange={handleTypeChange}
          onSwap={handleSwap}
          onSubmit={handleSubmit}
          onReset={handleReset}
        />

        <div className="mb-4">
          <h2 className="font-bold text-lg text-[#1E293B]">
            {resultsTitle}
            {!loading && !error && ` (${resultCount})`}
          </h2>
          {isSearchMode && meta.date && !loading && !error && (
            <p className="text-xs text-slate-500 mt-0.5">
              Departures shown for {formatJourneyDate(meta.date)}
            </p>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />
            <p className="text-sm text-slate-500 mt-3">
              {urlFrom && urlTo ? 'Searching routes...' : 'Loading transport routes...'}
            </p>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
            <p className="text-sm text-red-700 mb-3">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setNonce((count) => count + 1)}>
              Try Again
            </Button>
          </div>
        ) : resultCount === 0 ? (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            actionLabel={hasFilters ? 'Clear Search' : undefined}
            onAction={hasFilters ? handleReset : undefined}
          />
        ) : (
          <>
            <div
              id="transport-map"
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 mb-6 scroll-mt-20"
            >
              <h3 className="font-bold text-base text-[#1E293B] mb-1">Route Map</h3>
              <p className="text-xs text-slate-500 mb-3">
                See where the routes in your results go. Select one to see how far it travels.
              </p>
              {mapError ? (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">{mapError}</p>
              ) : (
                <TransportOverviewMap
                  routes={visibleMapRoutes}
                  selectedId={activeMapRouteId}
                  onSelect={setSelectedMapRouteId}
                />
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {isSearchMode
                ? options.map((option) => {
                    const routeId = getPrimaryLeg(option).route._id;
                    return (
                      <SearchResultCard
                        key={option.optionId}
                        option={option}
                        onShowOnMap={mappableIds.has(routeId) ? showRouteOnMap : undefined}
                        isOnMap={routeId === activeMapRouteId}
                        statusChip={statusChipFor(routeId)}
                      />
                    );
                  })
                : routes.map((route) => (
                    <TransportCard
                      key={route._id}
                      route={route}
                      onShowOnMap={mappableIds.has(route._id) ? showRouteOnMap : undefined}
                      isOnMap={route._id === activeMapRouteId}
                      statusChip={statusChipFor(route._id)}
                    />
                  ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}