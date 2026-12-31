import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Bus, Train, Ship, Clock, Bookmark, Loader2, AlertTriangle, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import FareDisplay from '../components/transport/FareDisplay';
import ScheduleCard from '../components/transport/ScheduleCard';
import TripRouteMap from '../components/transport/TripRouteMap';
import RouteStatusPanel from '../components/transport/tracking/RouteStatusPanel';
import { ROUTE_TYPE_COLORS } from '../utils/transportMapUtils';
import {
  PASSENGER_CATEGORY_LABELS,
  TYPE_LABELS,
  fetchTransportRouteById,
  formatDuration,
  formatFare,
  formatJourneyDate,
  formatVerifiedDate,
  getDataStatusInfo,
  summarizeDays,
  todayISO
} from '../services/transportService';

const TYPE_ICONS = {
  bus: <Bus className="w-6 h-6 text-[#2563EB]" />,
  train: <Train className="w-6 h-6 text-[#16A34A]" />,
  launch: <Ship className="w-6 h-6 text-[#F59E0B]" />
};

const selectClass =
  'w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-[#2563EB]';

export default function TransportDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { savedRoutes, toggleSaveItem } = useApp();

  // The chosen trip lives in the address bar: ?fromStop=...&toStop=...&date=YYYY-MM-DD
  const fromStop = searchParams.get('fromStop') || '';
  const toStop = searchParams.get('toStop') || '';
  const date = searchParams.get('date') || '';

  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [warning, setWarning] = useState('');

  // The "plan your trip" boxes
  const [plan, setPlan] = useState({ from: fromStop, to: toStop, date });
  const [planError, setPlanError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');
      setNotFound(false);
      setWarning('');
      try {
        let data;
        try {
          data = await fetchTransportRouteById(id, { fromStop, toStop, date });
        } catch (err) {
          // A wrong selection in the link should not hide the whole route
          if (err.status === 400 && (fromStop || toStop || date)) {
            data = await fetchTransportRouteById(id);
            if (!cancelled) setWarning(err.message || 'The selected trip is not valid for this route.');
          } else {
            throw err;
          }
        }
        if (!cancelled) setRoute(data);
      } catch (err) {
        if (cancelled) return;
        setRoute(null);
        if (err.status === 404 || err.status === 400) setNotFound(true);
        else setError(err.message || 'Could not load this route. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, fromStop, toStop, date]);

  // Keep the boxes in step with the link
  useEffect(() => {
    setPlan({ from: fromStop, to: toStop, date });
    setPlanError('');
  }, [fromStop, toStop, date]);

  const sequence = useMemo(() => route?.sequence || [], [route]);
  const selection = route?.selection || null;
  const segment = selection?.segment || null;

  const fromIndex = segment ? sequence.findIndex((entry) => entry.key === segment.from.key) : -1;
  const toIndex = segment ? sequence.findIndex((entry) => entry.key === segment.to.key) : -1;

  const goBack = () => {
    if (window.history.state && window.history.state.idx > 0) navigate(-1);
    else navigate('/transport');
  };

  const backButton = (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-5 cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" /> Back
    </button>
  );

  const applyPlan = (event) => {
    event.preventDefault();
    const fromPos = sequence.findIndex((entry) => entry.key === plan.from);
    const toPos = sequence.findIndex((entry) => entry.key === plan.to);

    if (fromPos === -1 || toPos === -1) {
      setPlanError('Choose both your boarding stop and your destination stop.');
      return;
    }
    if (toPos <= fromPos) {
      setPlanError('Your destination must come after your boarding stop on this route.');
      return;
    }
    if (plan.date && plan.date < todayISO()) {
      setPlanError('Choose today or a later date.');
      return;
    }

    const params = new URLSearchParams({ fromStop: plan.from, toStop: plan.to });
    if (plan.date) params.set('date', plan.date);
    setSearchParams(params);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {backButton}
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />
          <p className="text-sm text-slate-500 mt-3">Loading route details...</p>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {backButton}
        <EmptyState
          title="Route not available"
          description="This route does not exist or is not active right now."
        />
      </div>
    );
  }

  if (error || !route) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {backButton}
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700">{error || 'Could not load this route.'}</p>
        </div>
      </div>
    );
  }

  const isSaved = savedRoutes.includes(route._id);
  const statusInfo = getDataStatusInfo(route.dataStatus);
  const duration = formatDuration(route.estimatedDurationMinutes);
  const verifiedOn = formatVerifiedDate(route.lastVerifiedAt);
  const schedules = route.schedules || [];
  const fares = route.fares || [];
  const typeColor = ROUTE_TYPE_COLORS[route.transportType] || '#2563EB';
  const journeyLabel = route.journey ? formatJourneyDate(route.journey.date) : '';

  const stopStyle = (index) => {
    if (!segment) return { dot: 'bg-white border-slate-400', text: 'text-[#1E293B]', tag: null };
    if (index === fromIndex) return { dot: 'bg-[#16A34A] border-[#16A34A]', text: 'text-[#1E293B] font-bold', tag: 'Board here' };
    if (index === toIndex) return { dot: 'bg-[#DC2626] border-[#DC2626]', text: 'text-[#1E293B] font-bold', tag: 'Get off here' };
    if (index > fromIndex && index < toIndex) return { dot: 'bg-[#2563EB] border-[#2563EB]', text: 'text-[#1E293B]', tag: null };
    return { dot: 'bg-white border-slate-300', text: 'text-slate-400', tag: null };
  };

  const boardingOptions = sequence.slice(0, -1);
  const planFromIndex = sequence.findIndex((entry) => entry.key === plan.from);
  const destinationOptions = planFromIndex === -1 ? sequence.slice(1) : sequence.slice(planFromIndex + 1);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {backButton}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
              {TYPE_ICONS[route.transportType]}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="blue">{TYPE_LABELS[route.transportType] || route.transportType}</Badge>
                <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] mt-1">{route.name}</h1>
              <p className="text-xs text-slate-500">
                {route.operator || 'Operator not listed'}
                {verifiedOn && ` • Last verified ${verifiedOn}`}
              </p>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={() => toggleSaveItem('route', route._id, route.name)}>
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
            {isSaved ? 'Saved Route' : 'Save Route'}
          </Button>
        </div>

        {warning && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3 mt-5">
            {warning} Showing the whole route instead.
          </p>
        )}

        {route.image && (
          <img src={route.image} alt={route.name} className="w-full max-h-64 object-cover rounded-xl mt-6" loading="lazy" />
        )}

        {/* Current status (GPS, verified admin updates, timetable estimate) */}
        <div className="py-6 border-b border-slate-200">
          <RouteStatusPanel routeId={route._id} sequence={sequence} />
        </div>

        {/* Plan your trip */}
        <div className="py-6 border-b border-slate-200">
          <h2 className="font-bold text-base mb-1">Plan your trip on this route</h2>
          <p className="text-xs text-slate-500 mb-4">
            Choose where you board and where you get off to see the fare and the departures for your trip.
          </p>

          <form onSubmit={applyPlan} noValidate className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label htmlFor="plan-from" className="text-xs font-semibold text-slate-500 block mb-1">
                Boarding stop
              </label>
              <select
                id="plan-from"
                value={plan.from}
                onChange={(event) => {
                  const next = event.target.value;
                  const nextIndex = sequence.findIndex((entry) => entry.key === next);
                  const toPos = sequence.findIndex((entry) => entry.key === plan.to);
                  setPlan((current) => ({ ...current, from: next, to: toPos > nextIndex ? current.to : '' }));
                  setPlanError('');
                }}
                className={selectClass}
              >
                <option value="">Select boarding stop</option>
                {boardingOptions.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.position}. {entry.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="plan-to" className="text-xs font-semibold text-slate-500 block mb-1">
                Destination stop
              </label>
              <select
                id="plan-to"
                value={plan.to}
                onChange={(event) => {
                  setPlan((current) => ({ ...current, to: event.target.value }));
                  setPlanError('');
                }}
                className={selectClass}
              >
                <option value="">Select destination stop</option>
                {destinationOptions.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.position}. {entry.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="plan-date" className="text-xs font-semibold text-slate-500 block mb-1">
                Travel date
              </label>
              <input
                id="plan-date"
                type="date"
                min={todayISO()}
                value={plan.date}
                onChange={(event) => {
                  setPlan((current) => ({ ...current, date: event.target.value }));
                  setPlanError('');
                }}
                className={selectClass}
              />
            </div>

            <div className="sm:col-span-2">
              <Button type="submit" className="w-full">
                Check
              </Button>
            </div>
          </form>
          {planError && <p className="text-xs text-red-600 mt-2">{planError}</p>}
        </div>

        {/* Your trip */}
        {selection && segment && (
          <div className="py-6 border-b border-slate-200">
            <h2 className="font-bold text-base mb-3">Your trip</h2>

            <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-4 mb-4">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <div>
                  <span className="text-xs text-slate-500 block">Board at</span>
                  <span className="font-bold text-[#1E293B]">{segment.from.name}</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#2563EB]" />
                <div>
                  <span className="text-xs text-slate-500 block">Get off at</span>
                  <span className="font-bold text-[#1E293B]">{segment.to.name}</span>
                </div>
              </div>
              <p className="text-xs text-slate-600 mt-2">
                {segment.intermediateCount} stop{segment.intermediateCount === 1 ? '' : 's'} in between
                {segment.intermediateCount > 0 &&
                  `: ${segment.intermediateStops.map((stop) => stop.name).join(' → ')}`}
              </p>
              {duration && (
                <p className="text-xs text-slate-500 mt-1">
                  {segment.isFullRoute
                    ? `Journey time about ${duration}.`
                    : `The whole route takes about ${duration}. The time for your part of the route is not recorded.`}
                </p>
              )}
            </div>

            <h3 className="font-semibold text-sm mb-2">Fare for your trip</h3>
            <FareDisplay fares={selection.fares} />

            <h3 className="font-semibold text-sm mt-5 mb-2">
              Departures{selection.scheduleSummary.dateChecked && ` on ${formatJourneyDate(selection.scheduleSummary.dateChecked)}`}
            </h3>
            {selection.schedules.length > 0 ? (
              <div className="space-y-3">
                {selection.schedules.map((schedule) => (
                  <ScheduleCard
                    key={schedule._id}
                    schedule={schedule}
                    route={route}
                    showArrival={segment.alightingIsRouteEnd}
                    timeNote={
                      segment.boardingIsRouteStart
                        ? ''
                        : `This is when the vehicle leaves ${route.departureLocation}. The time at ${segment.from.name} is not recorded.`
                    }
                  />
                ))}
              </div>
            ) : selection.scheduleSummary.totalScheduled === 0 ? (
              <p className="text-sm text-slate-500">Schedule information is currently unavailable.</p>
            ) : (
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                No departure runs on {formatJourneyDate(selection.scheduleSummary.dateChecked)}. This route runs on:{' '}
                {summarizeDays(selection.scheduleSummary.runsOnDays)}.
              </p>
            )}
          </div>
        )}

        {/* Whole route summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-b border-slate-200">
          <div className="bg-slate-50 p-4 rounded-xl">
            <span className="text-xs text-slate-400 block">Route starts</span>
            <span className="font-bold text-base text-[#1E293B]">{route.departureLocation}</span>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl">
            <span className="text-xs text-slate-400 block">Route ends</span>
            <span className="font-bold text-base text-[#1E293B]">{route.arrivalLocation}</span>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl">
            <span className="text-xs text-slate-400 block">Whole route journey time</span>
            <span className="font-bold text-base text-[#1E293B] flex items-center gap-1">
              <Clock className="w-4 h-4" /> {duration || 'Not listed'}
            </span>
          </div>
        </div>

        {route.routeDescription && (
          <div className="py-6 border-b border-slate-200">
            <h2 className="font-bold text-base mb-2">About this route</h2>
            <p className="text-sm text-slate-600 whitespace-pre-line">{route.routeDescription}</p>
          </div>
        )}

        {/* Stops */}
        <div className="py-6 border-b border-slate-200">
          <h2 className="font-bold text-base mb-4">Stops in order</h2>
          <div className="space-y-3 pl-2">
            {sequence.map((entry, index) => {
              const style = stopStyle(index);
              return (
                <div key={entry.key} className="flex items-start gap-3">
                  <div className={`w-3.5 h-3.5 mt-1 rounded-full border-2 shrink-0 ${style.dot}`} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-sm ${style.text}`}>
                        {entry.position}. {entry.name}
                      </span>
                      {entry.kind === 'start' && <Badge variant="blue">Route start</Badge>}
                      {entry.kind === 'end' && <Badge variant="gray">Route end</Badge>}
                      {style.tag && <Badge variant={index === fromIndex ? 'green' : 'red'}>{style.tag}</Badge>}
                    </div>
                    {(entry.area || entry.address) && (
                      <p className="text-xs text-slate-500">{[entry.area, entry.address].filter(Boolean).join(' • ')}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {(route.stops || []).length === 0 && (
            <p className="text-xs text-slate-500 mt-3">Intermediate stops have not been added for this route yet.</p>
          )}
        </div>

        {/* Map */}
        <div className="py-6 border-b border-slate-200">
          <h2 className="font-bold text-base mb-4">Route map</h2>
          <TripRouteMap
            sequence={sequence}
            fromKey={segment?.from.key || null}
            toKey={segment?.to.key || null}
            color={typeColor}
          />
        </div>

        {/* All schedules */}
        <div className="py-6 border-b border-slate-200">
          <h2 className="font-bold text-base mb-1">All schedules of this route</h2>
          <p className="text-xs text-slate-500 mb-4">
            Times are for the whole route, from {route.departureLocation} to {route.arrivalLocation}. Times at the
            stops in between are not recorded.
            {journeyLabel && ` Marked for ${journeyLabel}.`}
          </p>
          {schedules.length === 0 ? (
            <p className="text-sm text-slate-500">Schedule information is currently unavailable.</p>
          ) : (
            <div className="space-y-3">
              {schedules.map((schedule) => (
                <ScheduleCard key={schedule._id} schedule={schedule} route={route} />
              ))}
            </div>
          )}
        </div>

        {/* All fares */}
        <div className="pt-6">
          <h2 className="font-bold text-base mb-4">All fares of this route (BDT)</h2>
          {fares.length === 0 ? (
            <p className="text-sm text-slate-500">Fare information is currently unavailable.</p>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="text-left font-semibold px-4 py-2.5">From</th>
                    <th className="text-left font-semibold px-4 py-2.5">To</th>
                    <th className="text-left font-semibold px-4 py-2.5">Category</th>
                    <th className="text-right font-semibold px-4 py-2.5">Fare</th>
                  </tr>
                </thead>
                <tbody>
                  {fares.map((fare) => {
                    const isSelected =
                      segment &&
                      segment.from.stopId &&
                      segment.to.stopId &&
                      fare.fromStop?._id === segment.from.stopId &&
                      fare.toStop?._id === segment.to.stopId;
                    const info = getDataStatusInfo(fare.dataStatus);
                    return (
                      <tr key={fare._id} className={`border-t border-slate-100 ${isSelected ? 'bg-green-50' : ''}`}>
                        <td className="px-4 py-2.5 text-[#1E293B]">{fare.fromStop?.name || '—'}</td>
                        <td className="px-4 py-2.5 text-[#1E293B]">
                          {fare.toStop?.name || '—'}
                          {isSelected && <span className="block text-xs font-semibold text-[#16A34A]">Your trip</span>}
                          {fare.notes && <span className="block text-xs text-slate-500">{fare.notes}</span>}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className="font-bold text-[#16A34A]">{formatFare(fare.fare)}</span>
                          {fare.dataStatus !== 'verified' && (
                            <span className="block mt-0.5">
                              <Badge variant={info.variant}>{info.label}</Badge>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <p className="text-xs text-slate-400 mt-6">
          Need to go back to the search? <Link to="/transport" className="text-[#2563EB] hover:underline">Open the Transport Hub</Link>
        </p>
      </div>
    </div>
  );
}