import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowDown, ArrowUp, Loader2, MapPin, Plus, Trash2 } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import PickLocationModal from '../components/transport/PickLocationModal';
import FormField, { inputClass, inputErrorClass } from '../components/admin/transport/FormField';
import { useAuth } from '../context/AuthContext';
import {
  PASSENGER_CATEGORY_LABELS,
  TYPE_LABELS,
  WEEKDAYS
} from '../services/transportService';
import {
  fetchMyRouteRequests,
  submitRouteRequest,
  withdrawRouteRequest
} from '../services/transportRequestService';

const STATUS_BADGES = {
  pending: { label: 'Waiting for review', variant: 'orange' },
  approved: { label: 'Approved', variant: 'green' },
  rejected: { label: 'Rejected', variant: 'red' }
};

const hasValue = (value) => value !== '' && value !== null && value !== undefined;
const toNumberOrNull = (value) => (hasValue(value) ? Number(value) : null);
const emptyPlace = () => ({ area: '', latitude: '', longitude: '' });

export default function TransportRequestPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('new');

  // ---- idCounter gives every row in the lists a stable key ----
  const idCounter = useRef(0);
  const nextId = () => {
    idCounter.current += 1;
    return idCounter.current;
  };
  const newSchedule = () => ({ id: nextId(), departureTime: '', arrivalTime: '', operatingDays: [], notes: '' });

  const [form, setForm] = useState({
    transportType: 'bus',
    name: '',
    operator: '',
    contactPhone: user?.phone || '',
    contactEmail: user?.email || '',
    departureLocation: '',
    arrivalLocation: '',
    estimatedDurationMinutes: '',
    routeDescription: ''
  });
  const [startPlace, setStartPlace] = useState(emptyPlace());
  const [endPlace, setEndPlace] = useState(emptyPlace());
  const [middleStops, setMiddleStops] = useState([]);
  const [schedules, setSchedules] = useState(() => [
    { id: 0, departureTime: '', arrivalTime: '', operatingDays: [], notes: '' }
  ]);
  const [fares, setFares] = useState([]);

  const [errors, setErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [pickTarget, setPickTarget] = useState(null); // 'start' | 'end' | stop id

  // ---- my requests ----
  const [myRequests, setMyRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState('');
  const [withdrawingId, setWithdrawingId] = useState(null);

  const loadMyRequests = useCallback(async () => {
    try {
      setRequestsLoading(true);
      setRequestsError('');
      setMyRequests(await fetchMyRouteRequests());
    } catch (err) {
      setRequestsError(err.message || 'Could not load your requests.');
    } finally {
      setRequestsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyRequests();
  }, [loadMyRequests]);

  // ---- helpers ----
  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const stopNames = [
    form.departureLocation.trim(),
    ...middleStops.map((stop) => stop.name.trim()),
    form.arrivalLocation.trim()
  ].filter(Boolean);

  const cls = (key) => `${inputClass} ${errors[key] ? inputErrorClass : ''}`;

  // ---- stops ----
  const addMiddleStop = () =>
    setMiddleStops((current) => [...current, { id: nextId(), name: '', ...emptyPlace() }]);

  const updateMiddleStop = (id, changes) =>
    setMiddleStops((current) => current.map((stop) => (stop.id === id ? { ...stop, ...changes } : stop)));

  const removeMiddleStop = (id) => setMiddleStops((current) => current.filter((stop) => stop.id !== id));

  const moveMiddleStop = (index, direction) =>
    setMiddleStops((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });

  // ---- map picking ----
  const placeFor = (target) => {
    if (target === 'start') return startPlace;
    if (target === 'end') return endPlace;
    return middleStops.find((stop) => stop.id === target) || emptyPlace();
  };

  const savePickedPlace = (target, latitude, longitude) => {
    if (target === 'start') setStartPlace((current) => ({ ...current, latitude, longitude }));
    else if (target === 'end') setEndPlace((current) => ({ ...current, latitude, longitude }));
    else updateMiddleStop(target, { latitude, longitude });
  };

  const otherPoints = (target) => {
    const all = [
      { key: 'start', place: startPlace },
      ...middleStops.map((stop) => ({ key: stop.id, place: stop })),
      { key: 'end', place: endPlace }
    ];
    return all
      .map((item, index) => ({ ...item, order: index + 1 }))
      .filter((item) => item.key !== target && hasValue(item.place.latitude) && hasValue(item.place.longitude))
      .map((item) => ({
        _id: String(item.key),
        order: item.order,
        location: { latitude: Number(item.place.latitude), longitude: Number(item.place.longitude) }
      }));
  };

  // ---- schedules ----
  const updateSchedule = (id, changes) =>
    setSchedules((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  const toggleScheduleDay = (id, dayId) =>
    setSchedules((current) =>
      current.map((item) => {
        if (item.id !== id) return item;
        const days = item.operatingDays.includes(dayId)
          ? item.operatingDays.filter((day) => day !== dayId)
          : [...item.operatingDays, dayId];
        return { ...item, operatingDays: days };
      })
    );

  // ---- fares ----
  const addFare = () =>
    setFares((current) => [
      ...current,
      { id: nextId(), fromStop: '', toStop: '', fare: '', passengerCategory: 'general', notes: '' }
    ]);

  const updateFare = (id, changes) =>
    setFares((current) => current.map((item) => (item.id === id ? { ...item, ...changes } : item)));

  // ---- validation ----
  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Route name is required.';
    if (!form.operator.trim()) next.operator = 'Company / operator name is required.';
    if (!/^[0-9+\-\s()]{6,30}$/.test(form.contactPhone.trim())) {
      next.contactPhone = 'Enter a valid contact phone number.';
    }
    if (form.contactEmail.trim() && !/^\S+@\S+\.\S+$/.test(form.contactEmail.trim())) {
      next.contactEmail = 'Enter a valid email address.';
    }
    if (!form.departureLocation.trim()) next.departureLocation = 'Starting location is required.';
    if (!form.arrivalLocation.trim()) next.arrivalLocation = 'Destination is required.';
    if (
      form.departureLocation.trim() &&
      form.departureLocation.trim().toLowerCase() === form.arrivalLocation.trim().toLowerCase()
    ) {
      next.arrivalLocation = 'Starting location and destination cannot be the same.';
    }
    if (hasValue(form.estimatedDurationMinutes)) {
      const minutes = Number(form.estimatedDurationMinutes);
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 2880) {
        next.estimatedDurationMinutes = 'Enter whole minutes between 1 and 2880.';
      }
    }

    const seen = new Set([form.departureLocation.trim().toLowerCase(), form.arrivalLocation.trim().toLowerCase()]);
    middleStops.forEach((stop) => {
      const key = stop.name.trim().toLowerCase();
      if (!key) next[`stop-${stop.id}`] = 'Stop name is required (or remove this row).';
      else if (seen.has(key)) next[`stop-${stop.id}`] = 'This stop name is already used.';
      seen.add(key);
    });

    schedules.forEach((item) => {
      if (!item.departureTime) next[`sch-time-${item.id}`] = 'Departure time is required.';
      if (item.operatingDays.length === 0) next[`sch-days-${item.id}`] = 'Select at least one day.';
    });

    fares.forEach((item) => {
      if (!item.fromStop || !item.toStop) next[`fare-stops-${item.id}`] = 'Choose both stops.';
      else if (item.fromStop === item.toStop) next[`fare-stops-${item.id}`] = 'Choose two different stops.';
      const amount = Number(item.fare);
      if (!hasValue(item.fare) || Number.isNaN(amount) || amount < 0) {
        next[`fare-amount-${item.id}`] = 'Enter a fare of 0 or more.';
      }
    });

    return next;
  };

  const resetForm = () => {
    setForm((current) => ({
      ...current,
      transportType: 'bus',
      name: '',
      operator: '',
      departureLocation: '',
      arrivalLocation: '',
      estimatedDurationMinutes: '',
      routeDescription: ''
    }));
    setStartPlace(emptyPlace());
    setEndPlace(emptyPlace());
    setMiddleStops([]);
    setSchedules([newSchedule()]);
    setFares([]);
    setErrors({});
    setServerErrors([]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    setServerErrors([]);
    if (Object.keys(found).length > 0) {
      toast.error('Please fix the highlighted fields.');
      return;
    }

    const toStopPayload = (name, place) => ({
      name: name.trim(),
      area: place.area.trim(),
      latitude: toNumberOrNull(place.latitude),
      longitude: toNumberOrNull(place.longitude)
    });

    const payload = {
      transportType: form.transportType,
      name: form.name.trim(),
      operator: form.operator.trim(),
      contactPhone: form.contactPhone.trim(),
      contactEmail: form.contactEmail.trim(),
      departureLocation: form.departureLocation.trim(),
      arrivalLocation: form.arrivalLocation.trim(),
      estimatedDurationMinutes: toNumberOrNull(form.estimatedDurationMinutes),
      routeDescription: form.routeDescription.trim(),
      stops: [
        toStopPayload(form.departureLocation, startPlace),
        ...middleStops.map((stop) => toStopPayload(stop.name, stop)),
        toStopPayload(form.arrivalLocation, endPlace)
      ],
      schedules: schedules.map((item) => ({
        departureTime: item.departureTime,
        arrivalTime: item.arrivalTime,
        operatingDays: item.operatingDays,
        notes: item.notes.trim()
      })),
      fares: fares.map((item) => ({
        fromStop: item.fromStop,
        toStop: item.toStop,
        fare: Number(item.fare),
        passengerCategory: item.passengerCategory,
        notes: item.notes.trim()
      }))
    };

    try {
      setSubmitting(true);
      const response = await submitRouteRequest(payload);
      toast.success(response.message || 'Request submitted.');
      resetForm();
      await loadMyRequests();
      setTab('mine');
    } catch (err) {
      if (Array.isArray(err.errors)) {
        setServerErrors([...new Set(err.errors.map((item) => item.message))]);
      }
      toast.error(err.message || 'Could not submit your request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async (request) => {
    if (!window.confirm(`Withdraw your request for "${request.name}"?`)) return;
    try {
      setWithdrawingId(request._id);
      const response = await withdrawRouteRequest(request._id);
      toast.success(response.message || 'Request withdrawn.');
      await loadMyRequests();
    } catch (err) {
      toast.error(err.message || 'Could not withdraw the request.');
    } finally {
      setWithdrawingId(null);
    }
  };

  const placeButton = (target, place) => (
    <button
      type="button"
      onClick={() => setPickTarget(target)}
      className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap ${
        hasValue(place.latitude) ? 'border-green-300 bg-green-50 text-green-700' : 'border-slate-300 text-slate-600 hover:bg-slate-50'
      }`}
    >
      <MapPin className="w-3.5 h-3.5" />
      {hasValue(place.latitude) ? 'Location set' : 'Set on map'}
    </button>
  );

  const pickPlace = pickTarget !== null ? placeFor(pickTarget) : null;
  const pickTitle =
    pickTarget === 'start'
      ? `Location of ${form.departureLocation || 'the starting point'}`
      : pickTarget === 'end'
      ? `Location of ${form.arrivalLocation || 'the destination'}`
      : `Location of ${placeFor(pickTarget)?.name || 'this stop'}`;

  return (
    <div>
      <PageHeader
        title="Add Your Transport Route"
        subtitle="Send us your bus, train or launch route. After an admin approves it, it appears on Shohor Toly."
        breadcrumb="Transport / Request"
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex gap-2 mb-5">
          {[
            { id: 'new', label: 'New Request' },
            { id: 'mine', label: `My Requests (${myRequests.length})` }
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer ${
                tab === item.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'mine' && (
          <div>
            {requestsLoading ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
              </div>
            ) : requestsError ? (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">{requestsError}</p>
            ) : myRequests.length === 0 ? (
              <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
                <p className="text-sm text-slate-500 mb-3">You have not sent any request yet.</p>
                <Button size="sm" onClick={() => setTab('new')}>
                  Send Your First Request
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {myRequests.map((request) => {
                  const badge = STATUS_BADGES[request.status];
                  return (
                    <div key={request._id} className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <Badge variant="blue">{TYPE_LABELS[request.transportType]}</Badge>
                        <Badge variant={badge.variant}>{badge.label}</Badge>
                      </div>
                      <h3 className="font-bold text-[#1E293B]">{request.name}</h3>
                      <p className="text-sm text-slate-600">
                        {request.departureLocation} → {request.arrivalLocation} • {request.operator}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Sent {new Date(request.createdAt).toLocaleDateString('en-GB')} • {request.stops.length} stops •{' '}
                        {request.schedules.length} schedules • {request.fares.length} fares
                      </p>

                      {request.status === 'rejected' && request.reviewNote && (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 mt-3">
                          Reason: {request.reviewNote}
                        </p>
                      )}

                      {request.status === 'approved' && request.approvedRoute && (
                        <Link
                          to={`/transport/${request.approvedRoute}`}
                          className="inline-block mt-3 text-sm font-semibold text-[#2563EB] hover:underline"
                        >
                          See your route on Shohor Toly →
                        </Link>
                      )}

                      {request.status === 'pending' && (
                        <button
                          type="button"
                          disabled={withdrawingId === request._id}
                          onClick={() => handleWithdraw(request)}
                          className="mt-3 px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50"
                        >
                          Withdraw Request
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'new' && (
          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {serverErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700">
                <p className="font-semibold mb-1">Please fix these problems:</p>
                <ul className="list-disc pl-5 space-y-0.5">
                  {serverErrors.map((message) => (
                    <li key={message}>{message}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* 1. Route information */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <h2 className="font-bold text-base">1. Route information</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Transport Type" htmlFor="req-type" required>
                  <select
                    id="req-type"
                    value={form.transportType}
                    onChange={(e) => setField('transportType', e.target.value)}
                    className={inputClass}
                  >
                    <option value="bus">Bus</option>
                    <option value="train">Train</option>
                    <option value="launch">Launch</option>
                  </select>
                </FormField>

                <FormField label="Company / Operator Name" htmlFor="req-operator" required error={errors.operator}>
                  <input
                    id="req-operator"
                    value={form.operator}
                    onChange={(e) => setField('operator', e.target.value)}
                    className={cls('operator')}
                    placeholder="e.g. Sonar Paribahan"
                  />
                </FormField>
              </div>

              <FormField label="Route Name" htmlFor="req-name" required error={errors.name}>
                <input
                  id="req-name"
                  value={form.name}
                  onChange={(e) => setField('name', e.target.value)}
                  className={cls('name')}
                  placeholder="e.g. Narayanganj to Dhaka (Gulistan)"
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Starting Location" htmlFor="req-from" required error={errors.departureLocation}>
                  <input
                    id="req-from"
                    value={form.departureLocation}
                    onChange={(e) => setField('departureLocation', e.target.value)}
                    className={cls('departureLocation')}
                    placeholder="e.g. Chashara"
                  />
                </FormField>

                <FormField label="Destination" htmlFor="req-to" required error={errors.arrivalLocation}>
                  <input
                    id="req-to"
                    value={form.arrivalLocation}
                    onChange={(e) => setField('arrivalLocation', e.target.value)}
                    className={cls('arrivalLocation')}
                    placeholder="e.g. Gulistan, Dhaka"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  label="Estimated Journey (minutes)"
                  htmlFor="req-duration"
                  error={errors.estimatedDurationMinutes}
                  hint="Optional. Example: 90 for 1h 30m."
                >
                  <input
                    id="req-duration"
                    type="number"
                    min="1"
                    max="2880"
                    value={form.estimatedDurationMinutes}
                    onChange={(e) => setField('estimatedDurationMinutes', e.target.value)}
                    className={cls('estimatedDurationMinutes')}
                  />
                </FormField>
              </div>

              <FormField label="Route Description (optional)" htmlFor="req-description">
                <textarea
                  id="req-description"
                  rows={3}
                  value={form.routeDescription}
                  onChange={(e) => setField('routeDescription', e.target.value)}
                  className={inputClass}
                  placeholder="Anything passengers should know about this route"
                />
              </FormField>
            </section>

            {/* 2. Contact */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div>
                <h2 className="font-bold text-base">2. Contact details</h2>
                <p className="text-xs text-slate-500">Only the admin sees this. It is used to check your request.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Phone Number" htmlFor="req-phone" required error={errors.contactPhone}>
                  <input
                    id="req-phone"
                    value={form.contactPhone}
                    onChange={(e) => setField('contactPhone', e.target.value)}
                    className={cls('contactPhone')}
                    placeholder="01XXXXXXXXX"
                  />
                </FormField>
                <FormField label="Email (optional)" htmlFor="req-email" error={errors.contactEmail}>
                  <input
                    id="req-email"
                    value={form.contactEmail}
                    onChange={(e) => setField('contactEmail', e.target.value)}
                    className={cls('contactEmail')}
                  />
                </FormField>
              </div>
            </section>

            {/* 3. Stops */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div>
                <h2 className="font-bold text-base">3. Stops in order</h2>
                <p className="text-xs text-slate-500">
                  The starting point and destination are filled from step 1. Add the stops in between, in the order
                  the vehicle reaches them. Use &quot;Set on map&quot; so people can see your route on the map.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                <Badge variant="blue">Start</Badge>
                <span className="text-sm font-semibold flex-1 min-w-[8rem]">
                  {form.departureLocation || 'Starting location (fill step 1)'}
                </span>
                <input
                  value={startPlace.area}
                  onChange={(e) => setStartPlace((c) => ({ ...c, area: e.target.value }))}
                  className={`${inputClass} sm:w-44`}
                  placeholder="Area (optional)"
                  aria-label="Starting point area"
                />
                {placeButton('start', startPlace)}
              </div>

              {middleStops.map((stop, index) => (
                <div key={stop.id}>
                  <div className="flex flex-wrap items-center gap-2 border border-slate-200 rounded-xl p-3">
                    <span className="text-xs font-bold text-slate-500 w-6">{index + 2}.</span>
                    <input
                      value={stop.name}
                      onChange={(e) => {
                        updateMiddleStop(stop.id, { name: e.target.value });
                        setErrors((c) => ({ ...c, [`stop-${stop.id}`]: undefined }));
                      }}
                      className={`${cls(`stop-${stop.id}`)} flex-1 min-w-[8rem]`}
                      placeholder="Stop name"
                      aria-label={`Stop ${index + 2} name`}
                    />
                    <input
                      value={stop.area}
                      onChange={(e) => updateMiddleStop(stop.id, { area: e.target.value })}
                      className={`${inputClass} sm:w-44`}
                      placeholder="Area (optional)"
                      aria-label={`Stop ${index + 2} area`}
                    />
                    {placeButton(stop.id, stop)}
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveMiddleStop(index, -1)} disabled={index === 0} className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer" aria-label="Move stop up">
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => moveMiddleStop(index, 1)} disabled={index === middleStops.length - 1} className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30 cursor-pointer" aria-label="Move stop down">
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => removeMiddleStop(stop.id)} className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer" aria-label="Remove stop">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {errors[`stop-${stop.id}`] && <p className="text-xs text-red-600 mt-1">{errors[`stop-${stop.id}`]}</p>}
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-2 border border-slate-200 rounded-xl p-3 bg-slate-50">
                <Badge variant="green">End</Badge>
                <span className="text-sm font-semibold flex-1 min-w-[8rem]">
                  {form.arrivalLocation || 'Destination (fill step 1)'}
                </span>
                <input
                  value={endPlace.area}
                  onChange={(e) => setEndPlace((c) => ({ ...c, area: e.target.value }))}
                  className={`${inputClass} sm:w-44`}
                  placeholder="Area (optional)"
                  aria-label="Destination area"
                />
                {placeButton('end', endPlace)}
              </div>

              <Button type="button" variant="outline" size="sm" onClick={addMiddleStop} disabled={middleStops.length >= 38}>
                <Plus className="w-4 h-4" /> Add a stop in between
              </Button>
            </section>

            {/* 4. Schedules */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div>
                <h2 className="font-bold text-base">4. Schedules</h2>
                <p className="text-xs text-slate-500">
                  Add every departure time. Choose the days each one runs, because not every service runs every day.
                </p>
              </div>

              {schedules.map((item, index) => (
                <div key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Schedule {index + 1}</span>
                    {schedules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setSchedules((current) => current.filter((row) => row.id !== item.id))}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Departure Time" htmlFor={`sch-dep-${item.id}`} required error={errors[`sch-time-${item.id}`]}>
                      <input
                        id={`sch-dep-${item.id}`}
                        type="time"
                        value={item.departureTime}
                        onChange={(e) => {
                          updateSchedule(item.id, { departureTime: e.target.value });
                          setErrors((c) => ({ ...c, [`sch-time-${item.id}`]: undefined }));
                        }}
                        className={cls(`sch-time-${item.id}`)}
                      />
                    </FormField>
                    <FormField label="Arrival Time (optional)" htmlFor={`sch-arr-${item.id}`}>
                      <input
                        id={`sch-arr-${item.id}`}
                        type="time"
                        value={item.arrivalTime}
                        onChange={(e) => updateSchedule(item.id, { arrivalTime: e.target.value })}
                        className={inputClass}
                      />
                    </FormField>
                  </div>

                  <FormField label="Operating Days" required error={errors[`sch-days-${item.id}`]}>
                    <div className="flex flex-wrap gap-2">
                      {WEEKDAYS.map((day) => (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => {
                            toggleScheduleDay(item.id, day.id);
                            setErrors((c) => ({ ...c, [`sch-days-${item.id}`]: undefined }));
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            item.operatingDays.includes(day.id)
                              ? 'bg-[#2563EB] border-[#2563EB] text-white'
                              : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {day.short}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => updateSchedule(item.id, { operatingDays: WEEKDAYS.map((day) => day.id) })}
                        className="text-xs text-[#2563EB] hover:underline cursor-pointer px-1"
                      >
                        All days
                      </button>
                    </div>
                  </FormField>

                  <FormField label="Notes (optional)" htmlFor={`sch-notes-${item.id}`}>
                    <input
                      id={`sch-notes-${item.id}`}
                      value={item.notes}
                      onChange={(e) => updateSchedule(item.id, { notes: e.target.value })}
                      className={inputClass}
                      placeholder="e.g. Not available on public holidays"
                    />
                  </FormField>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" onClick={() => setSchedules((c) => [...c, newSchedule()])} disabled={schedules.length >= 30}>
                <Plus className="w-4 h-4" /> Add another schedule
              </Button>
            </section>

            {/* 5. Fares */}
            <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div>
                <h2 className="font-bold text-base">5. Fares (optional)</h2>
                <p className="text-xs text-slate-500">
                  Fares are set between two stops from your list above. Different stop pairs can have different fares.
                </p>
              </div>

              {fares.length > 0 && stopNames.length < 2 && (
                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Fill the starting location and destination in step 1 first, so you can choose stops here.
                </p>
              )}

              {fares.map((item, index) => (
                <div key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Fare {index + 1}</span>
                    <button
                      type="button"
                      onClick={() => setFares((current) => current.filter((row) => row.id !== item.id))}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="From Stop" htmlFor={`fare-from-${item.id}`} required>
                      <select
                        id={`fare-from-${item.id}`}
                        value={item.fromStop}
                        onChange={(e) => {
                          updateFare(item.id, { fromStop: e.target.value });
                          setErrors((c) => ({ ...c, [`fare-stops-${item.id}`]: undefined }));
                        }}
                        className={cls(`fare-stops-${item.id}`)}
                      >
                        <option value="">Select stop</option>
                        {stopNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField label="To Stop" htmlFor={`fare-to-${item.id}`} required error={errors[`fare-stops-${item.id}`]}>
                      <select
                        id={`fare-to-${item.id}`}
                        value={item.toStop}
                        onChange={(e) => {
                          updateFare(item.id, { toStop: e.target.value });
                          setErrors((c) => ({ ...c, [`fare-stops-${item.id}`]: undefined }));
                        }}
                        className={cls(`fare-stops-${item.id}`)}
                      >
                        <option value="">Select stop</option>
                        {stopNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FormField label="Fare (BDT)" htmlFor={`fare-amount-${item.id}`} required error={errors[`fare-amount-${item.id}`]}>
                      <input
                        id={`fare-amount-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        value={item.fare}
                        onChange={(e) => {
                          updateFare(item.id, { fare: e.target.value });
                          setErrors((c) => ({ ...c, [`fare-amount-${item.id}`]: undefined }));
                        }}
                        className={cls(`fare-amount-${item.id}`)}
                      />
                    </FormField>

                    <FormField label="Passenger" htmlFor={`fare-cat-${item.id}`}>
                      <select
                        id={`fare-cat-${item.id}`}
                        value={item.passengerCategory}
                        onChange={(e) => updateFare(item.id, { passengerCategory: e.target.value })}
                        className={inputClass}
                      >
                        {Object.entries(PASSENGER_CATEGORY_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField label="Notes (optional)" htmlFor={`fare-notes-${item.id}`}>
                      <input
                        id={`fare-notes-${item.id}`}
                        value={item.notes}
                        onChange={(e) => updateFare(item.id, { notes: e.target.value })}
                        className={inputClass}
                        placeholder="e.g. AC bus"
                      />
                    </FormField>
                  </div>
                </div>
              ))}

              <Button type="button" variant="outline" size="sm" onClick={addFare} disabled={fares.length >= 100}>
                <Plus className="w-4 h-4" /> Add a fare
              </Button>
            </section>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
              An admin will check your request before it is published. Please enter only correct information.
              Wrong or fake routes will be rejected.
            </div>

            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={submitting}>
                {submitting ? 'Sending...' : 'Send Request for Approval'}
              </Button>
            </div>
          </form>
        )}
      </div>

      {pickTarget !== null && pickPlace && (
        <PickLocationModal
          title={pickTitle}
          latitude={pickPlace.latitude}
          longitude={pickPlace.longitude}
          otherPoints={otherPoints(pickTarget)}
          onSave={(lat, lng) => savePickedPlace(pickTarget, lat, lng)}
          onClose={() => setPickTarget(null)}
        />
      )}
    </div>
  );
}