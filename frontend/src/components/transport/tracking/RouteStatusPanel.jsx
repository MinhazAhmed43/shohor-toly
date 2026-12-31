import { useMemo, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import Button from '../../common/Button';
import StatusBadge, { STATE_META } from './StatusBadge';
import VehicleStatusCard from './VehicleStatusCard';
import LiveRouteMap from './LiveRouteMap';
import useVisibilityPolling, { useNow } from '../../../hooks/useVisibilityPolling';
import {
  DEFAULT_THRESHOLDS,
  applyClientFreshness,
  bestStateOf,
  fetchRouteStatus,
  formatDhakaClock
} from '../../../services/trackingService';

const REFRESH_MS = 15000;

// "Current status" of a route: every vehicle with its status label, the source of the information
// and the time of the last update. Refreshes by itself while the page is open and visible.
export default function RouteStatusPanel({ routeId, sequence }) {
  const { data, error, loading, fetchedAt, failures, refresh } = useVisibilityPolling(
    () => fetchRouteStatus(routeId),
    { intervalMs: REFRESH_MS, resetKey: routeId }
  );
  const now = useNow(5000);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  const thresholds = data?.thresholds || DEFAULT_THRESHOLDS;

  // Status of each vehicle, checked again for age on this device
  const items = useMemo(
    () =>
      (data?.vehicles || []).map((item) => ({
        vehicle: item.vehicle,
        status: applyClientFreshness(item.status, fetchedAt, now, thresholds)
      })),
    [data, fetchedAt, now, thresholds]
  );

  const hasMapData = items.some(
    ({ status }) =>
      status.gps || (status.source === 'manual' && status.manual && (status.stop || status.nextStop))
  );

  const estimate = data?.scheduleEstimate;
  const estimateState = estimate && (estimate.kind === 'upcoming' || estimate.kind === 'passed') ? 'estimated' : 'unavailable';
  const headlineState = items.length > 0 ? bestStateOf(items.map((item) => item.status.state)) : estimateState;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
        <h2 className="font-bold text-base">Current status</h2>
        {data && <StatusBadge state={headlineState} />}
      </div>
      <p className="text-xs text-slate-500 mb-3">
        Every status shows where the information comes from and when it was received. Times are Bangladesh time.
      </p>

      <details className="mb-4 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
        <summary className="cursor-pointer font-semibold text-[#2563EB]">What do the labels mean?</summary>
        <ul className="mt-2 space-y-1.5">
          {Object.entries(STATE_META).map(([state, meta]) => (
            <li key={state} className="flex flex-wrap items-center gap-2">
              <StatusBadge state={state} size="sm" />
              <span>{meta.meaning}</span>
            </li>
          ))}
        </ul>
      </details>

      {loading && !data ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] mx-auto" />
          <p className="text-sm text-slate-500 mt-2">Checking the current status...</p>
        </div>
      ) : !data ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center">
          <AlertTriangle className="w-5 h-5 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700 mb-3">
            {error?.message || 'Could not load the status.'} We will keep trying.
          </p>
          <Button variant="outline" size="sm" onClick={refresh}>
            Try Again Now
          </Button>
        </div>
      ) : (
        <>
          {items.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-sm text-[#1E293B]">No vehicle of this route is being tracked</p>
                <StatusBadge state={estimateState} />
              </div>
              <p className="text-sm text-[#1E293B] mt-2">{estimate?.message || 'No current status information is available.'}</p>
              {estimateState === 'estimated' && (
                <p className="text-xs text-slate-500 mt-1">
                  Source: <span className="font-semibold">Timetable (an estimate, not a real position)</span>
                </p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {items.map(({ vehicle, status }, index) => (
                <VehicleStatusCard
                  key={vehicle._id}
                  item={{ vehicle, status: data.vehicles[index].status }}
                  fetchedAt={fetchedAt}
                  now={now}
                  thresholds={thresholds}
                  selected={selectedVehicleId === vehicle._id}
                  onSelect={setSelectedVehicleId}
                  canShowOnMap={Boolean(
                    status.gps || (status.source === 'manual' && status.manual && (status.stop || status.nextStop))
                  )}
                />
              ))}
            </div>
          )}

          {hasMapData && (
            <div className="mt-5">
              <h3 className="font-semibold text-sm mb-2">Live map</h3>
              <LiveRouteMap
                sequence={sequence}
                items={items}
                selectedVehicleId={selectedVehicleId}
                now={now}
              />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 text-xs text-slate-500">
            <span>
              Last checked {fetchedAt ? formatDhakaClock(fetchedAt) : '—'}. Refreshes every {REFRESH_MS / 1000} seconds
              while this page is open.
            </span>
            <button type="button" onClick={refresh} className="font-semibold text-[#2563EB] hover:underline cursor-pointer">
              Refresh now
            </button>
          </div>

          {error && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mt-2">
              Could not refresh the status{failures > 1 ? ` (${failures} tries)` : ''}. The information above is from{' '}
              {fetchedAt ? formatDhakaClock(fetchedAt) : 'an earlier check'} and its labels are checked for age.
              Trying again automatically.
            </p>
          )}
        </>
      )}
    </div>
  );
}