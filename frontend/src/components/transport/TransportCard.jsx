import { Link } from 'react-router-dom';
import { Bus, Train, Ship, Clock, ArrowRight, Bookmark, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';
import {
  PASSENGER_CATEGORY_LABELS,
  TYPE_LABELS,
  formatDuration,
  formatFare,
  formatTime,
  getDataStatusInfo
} from '../../services/transportService';

const TYPE_ICONS = {
  bus: <Bus className="w-4 h-4 text-[#2563EB]" />,
  train: <Train className="w-4 h-4 text-[#16A34A]" />,
  launch: <Ship className="w-4 h-4 text-[#F59E0B]" />
};

// route = one route object from the Shohor Toly API.
// searchMode = true when the card comes from a "from -> to" search
// (then it also shows the matched trip, departure times and the fare for that trip).
// onShowOnMap = optional function(routeId); when given, a "Show on map" button is shown.
// isOnMap = true when this route is the one currently selected on the map.
// statusChip = optional small transport status label (see RouteStatusChip).
export default function TransportCard({ route, searchMode = false, onShowOnMap, isOnMap = false, statusChip = null }) {
  const { savedRoutes, toggleSaveItem } = useApp();

  const routeId = route._id;
  const isSaved = savedRoutes.includes(routeId);
  const statusInfo = getDataStatusInfo(route.dataStatus);
  const detailsPath = `/transport/${routeId}`;
  const duration = formatDuration(route.estimatedDurationMinutes);

  const schedules = Array.isArray(route.schedules) ? route.schedules : [];
  const tripFares = Array.isArray(route.fares) ? route.fares : [];
  const hasMinFare = route.minFare !== null && route.minFare !== undefined;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition-all">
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
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          <button
            onClick={() => toggleSaveItem('route', routeId, route.name)}
            className={`p-1.5 rounded-lg border border-slate-200 cursor-pointer ${
              isSaved ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-400 hover:text-slate-700'
            }`}
            aria-label="Save route"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {statusChip && <div className="mt-3">{statusChip}</div>}

      {searchMode && route.matchedFrom && route.matchedTo && (
        <div className="mt-3 bg-blue-50/70 border border-blue-100 rounded-lg px-3 py-2 text-xs sm:text-sm text-[#1E293B]">
          <span className="text-slate-500">Your trip: </span>
          <span className="font-semibold">{route.matchedFrom}</span>
          <ArrowRight className="w-3.5 h-3.5 inline mx-1.5 text-[#2563EB]" />
          <span className="font-semibold">{route.matchedTo}</span>
          {route.stopsBetween > 0 && (
            <span className="text-slate-500"> ({route.stopsBetween} stops in between)</span>
          )}
        </div>
      )}

      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div>
          <span className="text-xs text-slate-400 block">From</span>
          <span className="font-semibold text-sm text-[#1E293B]">{route.departureLocation}</span>
        </div>

        <div className="flex flex-col items-start sm:items-center text-xs text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <Clock className="w-3.5 h-3.5" /> {duration || 'Duration not listed'}
          </span>
          <div className="flex items-center gap-1 text-slate-300 my-1">
            <span>••••</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>••••</span>
          </div>
          <span>
            {route.stopCount || 0} stop{route.stopCount === 1 ? '' : 's'}
            {!searchMode && ` • ${route.scheduleCount || 0} schedule${route.scheduleCount === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="sm:text-right">
          <span className="text-xs text-slate-400 block">To</span>
          <span className="font-semibold text-sm text-[#1E293B]">{route.arrivalLocation}</span>
        </div>
      </div>

      {searchMode && (
        <div className="pb-3">
          <span className="text-xs text-slate-500 block mb-1.5">Departures</span>
          {schedules.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {schedules.slice(0, 6).map((schedule) => (
                <span
                  key={schedule._id}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-[#1E293B]"
                >
                  {formatTime(schedule.departureTime)}
                </span>
              ))}
              {schedules.length > 6 && (
                <span className="px-2.5 py-1 text-xs text-slate-500">
                  +{schedules.length - 6} more
                </span>
              )}
            </div>
          ) : (
            <p className="text-xs text-amber-700">
              No departures found for the selected day. Open the route to see all schedules.
            </p>
          )}
        </div>
      )}

      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm">
          {searchMode && tripFares.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {tripFares.slice(0, 3).map((fare) => (
                <span key={fare._id} className="text-xs text-slate-500">
                  {PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'}{' '}
                  <span className="text-base font-bold text-[#16A34A]">{formatFare(fare.fare)}</span>
                </span>
              ))}
            </div>
          ) : searchMode ? (
            <span className="text-xs text-slate-500">Fare for this trip not added yet</span>
          ) : hasMinFare ? (
            <>
              <span className="text-xs text-slate-500">Fares from </span>
              <span className="text-base font-bold text-[#16A34A]">{formatFare(route.minFare)}</span>
            </>
          ) : (
            <span className="text-xs text-slate-500">Fare not added yet</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {onShowOnMap && (
            <button
              type="button"
              onClick={() => onShowOnMap(routeId)}
              className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer hover:underline ${
                isOnMap ? 'text-[#16A34A]' : 'text-slate-600'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              {isOnMap ? 'Shown on map' : 'Show on map'}
            </button>
          )}
          <Link to={detailsPath} className="text-xs font-semibold text-[#2563EB] hover:underline">
            View Route, Stops & Fares →
          </Link>
        </div>
      </div>
    </div>
  );
}