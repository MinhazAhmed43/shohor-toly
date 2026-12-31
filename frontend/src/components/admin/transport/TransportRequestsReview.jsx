import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import EmptyState from '../../common/EmptyState';
import RouteMap from '../../transport/RouteMap';
import FormField, { inputClass } from './FormField';
import {
  listAdminRouteRequests,
  reviewRouteRequest
} from '../../../services/transportRequestService';
import {
  PASSENGER_CATEGORY_LABELS,
  TYPE_LABELS,
  formatDuration,
  formatFare,
  formatTime,
  summarizeDays
} from '../../../services/transportService';

const STATUS_FILTERS = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'all', label: 'All' }
];

const STATUS_BADGES = {
  pending: { label: 'Pending', variant: 'orange' },
  approved: { label: 'Approved', variant: 'green' },
  rejected: { label: 'Rejected', variant: 'red' }
};

// Everything the user sent, so the admin can check it before approving
function RequestDetails({ request }) {
  // Convert the request's stops to the shape the map component understands
  const mapStops = useMemo(
    () =>
      request.stops.map((stop, index) => ({
        _id: `${request._id}-${index}`,
        order: index + 1,
        name: stop.name,
        area: stop.area,
        location: { latitude: stop.latitude, longitude: stop.longitude }
      })),
    [request]
  );

  const duration = formatDuration(request.estimatedDurationMinutes);

  return (
    <div className="space-y-5 text-sm">
      <div>
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <Badge variant="blue">{TYPE_LABELS[request.transportType]}</Badge>
          <Badge variant={STATUS_BADGES[request.status].variant}>{STATUS_BADGES[request.status].label}</Badge>
        </div>
        <h3 className="font-bold text-base text-[#1E293B]">{request.name}</h3>
        <p className="text-slate-600">
          {request.departureLocation} → {request.arrivalLocation}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {request.operator} • {duration || 'Duration not listed'}
        </p>
        {request.routeDescription && (
          <p className="text-slate-600 mt-2 whitespace-pre-line">{request.routeDescription}</p>
        )}
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
        <p className="text-xs font-semibold text-slate-500 mb-1">Requested by</p>
        <p className="text-[#1E293B] font-medium">{request.requestedBy?.name || 'Unknown user'}</p>
        <p className="text-xs text-slate-600">Account email: {request.requestedBy?.email || '—'}</p>
        <p className="text-xs text-slate-600">Contact phone: {request.contactPhone}</p>
        {request.contactEmail && <p className="text-xs text-slate-600">Contact email: {request.contactEmail}</p>}
      </div>

      <div>
        <p className="font-semibold text-[#1E293B] mb-2">Stops ({request.stops.length})</p>
        <ol className="space-y-1">
          {request.stops.map((stop, index) => (
            <li key={`${stop.name}-${index}`} className="flex flex-wrap items-center gap-x-2 text-slate-700">
              <span className="text-xs font-bold text-slate-400 w-5">{index + 1}.</span>
              <span>{stop.name}</span>
              {stop.area && <span className="text-xs text-slate-500">({stop.area})</span>}
              {stop.latitude !== null && stop.latitude !== undefined ? (
                <span className="text-xs text-green-700">on map</span>
              ) : (
                <span className="text-xs text-slate-400">no map location</span>
              )}
            </li>
          ))}
        </ol>
      </div>

      <RouteMap stops={mapStops} />

      <div>
        <p className="font-semibold text-[#1E293B] mb-2">Schedules ({request.schedules.length})</p>
        <ul className="space-y-1.5">
          {request.schedules.map((schedule, index) => (
            <li key={index} className="text-slate-700">
              <span className="font-semibold">{formatTime(schedule.departureTime)}</span>
              {schedule.arrivalTime && <span className="text-xs text-slate-500"> → {formatTime(schedule.arrivalTime)}</span>}
              <span className="text-xs text-slate-500"> • {summarizeDays(schedule.operatingDays)}</span>
              {schedule.notes && <span className="block text-xs text-slate-500">{schedule.notes}</span>}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="font-semibold text-[#1E293B] mb-2">Fares ({request.fares.length})</p>
        {request.fares.length === 0 ? (
          <p className="text-xs text-slate-500">No fares were sent.</p>
        ) : (
          <ul className="space-y-1.5">
            {request.fares.map((fare, index) => (
              <li key={index} className="text-slate-700">
                {fare.fromStop} → {fare.toStop}:{' '}
                <span className="font-semibold text-[#16A34A]">{formatFare(fare.fare)}</span>
                <span className="text-xs text-slate-500">
                  {' '}
                  ({PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'})
                </span>
                {fare.notes && <span className="block text-xs text-slate-500">{fare.notes}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {request.status === 'rejected' && request.reviewNote && (
        <p className="text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
          Rejection reason: {request.reviewNote}
        </p>
      )}
    </div>
  );
}

// Admin screen: review route requests sent by users. Approving adds the route to Shohor Toly.
export default function TransportRequestsReview({ onChanged }) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [viewing, setViewing] = useState(null); // request shown in the detail window
  const [rejecting, setRejecting] = useState(null); // request being rejected
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setRequests(await listAdminRouteRequests(statusFilter));
    } catch (err) {
      setError(err.message || 'Could not load the requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (request) => {
    if (
      !window.confirm(
        `Approve "${request.name}"?\n\nThe route, its stops, schedules and fares will be added and shown to everyone.`
      )
    ) {
      return;
    }
    try {
      setBusyId(request._id);
      const response = await reviewRouteRequest(request._id, 'approved');
      toast.success(response.message || 'Request approved.');
      setViewing(null);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err.message || 'Could not approve the request.');
    } finally {
      setBusyId(null);
    }
  };

  const submitRejection = async () => {
    if (rejectReason.trim().length < 3) {
      setRejectError('Please write a short reason (at least 3 characters).');
      return;
    }
    try {
      setBusyId(rejecting._id);
      const response = await reviewRouteRequest(rejecting._id, 'rejected', rejectReason.trim());
      toast.success(response.message || 'Request rejected.');
      setRejecting(null);
      setRejectReason('');
      setViewing(null);
      await load();
      onChanged?.();
    } catch (err) {
      setRejectError(err.message || 'Could not reject the request.');
    } finally {
      setBusyId(null);
    }
  };

  const openReject = (request) => {
    setRejecting(request);
    setRejectReason('');
    setRejectError('');
  };

  const actionButtons = (request) =>
    request.status === 'pending' && (
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={busyId === request._id} onClick={() => approve(request)}>
          Approve
        </Button>
        <button
          type="button"
          disabled={busyId === request._id}
          onClick={() => openReject(request)}
          className="px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    );

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {STATUS_FILTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setStatusFilter(item.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              statusFilter === item.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700 mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={load}>
            Try Again
          </Button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          title="No requests here"
          description={
            statusFilter === 'pending'
              ? 'There are no requests waiting for review.'
              : 'No requests match this filter.'
          }
        />
      ) : (
        <div className="space-y-3">
          {requests.map((request) => {
            const badge = STATUS_BADGES[request.status];
            return (
              <div key={request._id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Badge variant="blue">{TYPE_LABELS[request.transportType]}</Badge>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                  <span className="text-xs text-slate-400">
                    {new Date(request.createdAt).toLocaleDateString('en-GB')}
                  </span>
                </div>
                <h3 className="font-bold text-[#1E293B]">{request.name}</h3>
                <p className="text-sm text-slate-600">
                  {request.departureLocation} → {request.arrivalLocation} • {request.operator}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  By {request.requestedBy?.name || 'Unknown user'} • {request.contactPhone} • {request.stops.length}{' '}
                  stops • {request.schedules.length} schedules • {request.fares.length} fares
                </p>

                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => setViewing(request)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    View All Details
                  </button>
                  {actionButtons(request)}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewing && (
        <Modal isOpen onClose={() => setViewing(null)} title="Route Request Details">
          <RequestDetails request={viewing} />
          {viewing.status === 'pending' && (
            <div className="mt-5 pt-4 border-t border-slate-100">{actionButtons(viewing)}</div>
          )}
        </Modal>
      )}

      {rejecting && (
        <Modal isOpen onClose={() => setRejecting(null)} title="Reject Request">
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Tell the sender why <strong>{rejecting.name}</strong> is being rejected. They will see this message.
            </p>
            <FormField label="Reason" htmlFor="reject-reason" required error={rejectError}>
              <textarea
                id="reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => {
                  setRejectReason(e.target.value);
                  setRejectError('');
                }}
                className={inputClass}
                maxLength={500}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejecting(null)} disabled={busyId === rejecting._id}>
                Cancel
              </Button>
              <Button onClick={submitRejection} disabled={busyId === rejecting._id}>
                {busyId === rejecting._id ? 'Rejecting...' : 'Reject Request'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}