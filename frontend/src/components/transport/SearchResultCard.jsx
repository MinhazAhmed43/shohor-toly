import { Link } from 'react-router-dom';
import { Bus, Train, Ship, Clock, ArrowRight, Bookmark, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';
import FareDisplay from './FareDisplay';
import {
  TYPE_LABELS,
  buildRouteDetailsPath,
  formatDuration,
  formatJourneyDate,
  formatTime,
  getDataStatusInfo,
  getPrimaryLeg,
  summarizeDays,
  worstDataStatus
} from '../../services/transportService';

const TYPE_ICONS = {
  bus: <Bus className="w-4 h-4 text-[#2563EB]" />,
  train: <Train className="w-4 h-4 text-[#16A34A]" />,
  launch: <Ship className="w-4 h-4 text-[#F59E0B]" />
};

const MAX_TIME_CHIPS = 6;

// One result of a "from -> to" search. Shows only real database information.
// option = one item of the search API (a direct route has one leg).
export default function SearchResultCard({ option, onShowOnMap, isOnMap = false, statusChip = null }) {
  const { savedRoutes, toggleSaveItem } = useApp();
  const leg = getPrimaryLeg(option);
  if (!leg) return null;

  const { route, segment, schedules, scheduleSummary, fares } = leg;
  const isSaved = savedRoutes.includes(route._id);
  const routeStatus = getDataStatusInfo(route.dataStatus);

  const detailsPath = buildRouteDetailsPath(route._id, {
    fromStop: segment.from.key,
    toStop: segment.to.key,
    date: scheduleSummary.dateChecked
  });

  const duration = formatDuration(route.estimatedDurationMinutes);
  let durationText = 'Journey time not listed';
  if (duration) {
    durationText = segment.isFullRoute ? `Journey about ${duration}` : `Whole route about ${duration}`;
  }

  const scheduleStatus = worstDataStatus(schedules);
  const scheduleInfo = getDataStatusInfo(scheduleStatus);
  const stopNames = segment.intermediateStops.map((stop) => stop.name);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition-all">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
            {TYPE_ICONS[route.transportType]}
          </div>
          <div className="min-w-0">
            <Link
              to={detailsPath}
              className="font-bold text-sm sm:text-base text-[#1E293B] hover:text-[#2563EB] block truncate"
            >
              {route.name}
            </Link>
            <p className="text-xs text-slate-500 truncate">
              {TYPE_LABELS[route.transportType] || route.transportType}
              {' • '}
              {route.operator || 'Operator not listed'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={routeStatus.variant}>{routeStatus.label}</Badge>
          <button
            onClick={() => toggleSaveItem('route', route._id, route.name)}
            className={`p-1.5 rounded-lg border border-slate-200 cursor-pointer ${
              isSaved ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-400 hover:text-slate-700'
            }`}
            aria-label="Save route"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {statusChip && <div className="pt-3">{statusChip}</div>}

      {/* Your trip */}
      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div>
          <span className="text-xs text-slate-400 block">Board at</span>
          <span className="font-semibold text-sm text-[#1E293B]">{segment.from.name}</span>
        </div>
        <div className="flex flex-col items-start sm:items-center text-xs text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <Clock className="w-3.5 h-3.5" /> {durationText}
          </span>
          <div className="flex items-center gap-1 text-slate-300 my-1">
            <span>••••</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>••••</span>
          </div>
          <span>
            {segment.intermediateCount} stop{segment.intermediateCount === 1 ? '' : 's'} in between
          </span>
        </div>
        <div className="sm:text-right">
          <span className="text-xs text-slate-400 block">Get off at</span>
          <span className="font-semibold text-sm text-[#1E293B]">{segment.to.name}</span>
        </div>
      </div>

      {stopNames.length > 0 && (
        <details className="text-xs text-slate-600 pb-3">
          <summary className="cursor-pointer font-medium text-[#2563EB]">Show the stops in between</summary>
          <p className="mt-1.5 leading-relaxed">{stopNames.join(' → ')}</p>
        </details>
      )}

      {/* Departures */}
      <div className="pb-3">
        <div className="flex flex-wrap items-center gap-2 mb-1.5">
          <span className="text-xs text-slate-500">
            Departures
            {scheduleSummary.dateChecked && ` on ${formatJourneyDate(scheduleSummary.dateChecked)}`}
          </span>
          {schedules.length > 0 && <Badge variant={scheduleInfo.variant}>Schedule {scheduleInfo.label.toLowerCase()}</Badge>}
        </div>

        {schedules.length > 0 ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              {schedules.slice(0, MAX_TIME_CHIPS).map((schedule) => (
                <span
                  key={schedule._id}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-[#1E293B]"
                >
                  {formatTime(schedule.departureTime)}
                  {segment.alightingIsRouteEnd && schedule.arrivalTime && ` → ${formatTime(schedule.arrivalTime)}`}
                  {schedule.status === 'seasonal' && <span className="font-normal text-amber-700"> (seasonal)</span>}
                </span>
              ))}
              {schedules.length > MAX_TIME_CHIPS && (
                <span className="px-2.5 py-1 text-xs text-slate-500">+{schedules.length - MAX_TIME_CHIPS} more</span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1.5">
              {segment.boardingIsRouteStart
                ? `Departure times from ${route.departureLocation}.`
                : `These are the times the vehicle leaves ${route.departureLocation}. The time at ${segment.from.name} is not recorded.`}
            </p>
          </>
        ) : scheduleSummary.totalScheduled === 0 ? (
          <p className="text-xs text-slate-500">Schedule information is currently unavailable.</p>
        ) : (
          <p className="text-xs text-amber-700">
            No departure runs on this date. This route runs on: {summarizeDays(scheduleSummary.runsOnDays)}.
          </p>
        )}

        {scheduleSummary.runsOnDays.length > 0 && (
          <p className="text-xs text-slate-500 mt-1">Operating days: {summarizeDays(scheduleSummary.runsOnDays)}</p>
        )}
      </div>

      {/* Fare + actions */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <FareDisplay fares={fares} compact />
        <div className="flex flex-wrap items-center gap-3">
          {onShowOnMap && (
            <button
              type="button"
              onClick={() => onShowOnMap(route._id)}
              className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer hover:underline ${
                isOnMap ? 'text-[#16A34A]' : 'text-slate-600'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {isOnMap ? 'Shown on map' : 'Show on map'}
            </button>
          )}
          <Link to={detailsPath} className="text-xs font-semibold text-[#2563EB] hover:underline">
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}