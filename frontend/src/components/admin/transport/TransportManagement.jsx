import { useCallback, useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import EmptyState from '../../common/EmptyState';
import RouteFormModal from './RouteFormModal';
import RouteManager from './RouteManager';
import TransportRequestsReview from './TransportRequestsReview';
import TrackingManagement from './TrackingManagement';
import { inputClass } from './FormField';
import {
  listAdminRoutes,
  setRouteStatus,
  deleteRoute
} from '../../../services/transportAdminService';
import { listAdminRouteRequests } from '../../../services/transportRequestService';
import {
  TYPE_LABELS,
  formatDuration,
  formatFare,
  getDataStatusInfo
} from '../../../services/transportService';

const dangerButton =
  'px-3 py-1.5 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50';
const plainButton =
  'px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-50';

// Transport section of the Admin Dashboard: list of routes + add/edit/activate/delete,
// and a manager screen for the stops, schedules and fares of one route.
export default function TransportManagement() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  const [view, setView] = useState('routes'); // 'routes' | 'requests' | 'tracking'
  const [pendingCount, setPendingCount] = useState(null);
  const [managingId, setManagingId] = useState(null);
  const [formState, setFormState] = useState(null); // { route } while the route form is open
  const [busyId, setBusyId] = useState(null);

  // Wait a little after typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadRoutes = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await listAdminRoutes({
        transportType: typeFilter,
        status: statusFilter,
        search
      });
      setRoutes(data);
    } catch (err) {
      setError(err.message || 'Could not load transport routes.');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, statusFilter, search]);

  useEffect(() => {
    if (!managingId && view === 'routes') loadRoutes();
  }, [managingId, view, loadRoutes]);

  // Number of requests waiting for the admin (shown on the "Requests" tab)
  const loadPendingCount = useCallback(async () => {
    try {
      const pending = await listAdminRouteRequests('pending');
      setPendingCount(pending.length);
    } catch {
      setPendingCount(null);
    }
  }, []);

  useEffect(() => {
    loadPendingCount();
  }, [loadPendingCount, view]);

  const toggleActive = async (route) => {
    const action = route.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} "${route.name}"?`)) return;
    try {
      setBusyId(route._id);
      const response = await setRouteStatus(route._id, !route.isActive);
      toast.success(response.message || 'Route updated.');
      await loadRoutes();
    } catch (err) {
      toast.error(err.message || 'Could not change the route status.');
    } finally {
      setBusyId(null);
    }
  };

  const removeRoute = async (route) => {
    const message =
      `Permanently delete "${route.name}"?\n\n` +
      `This will also delete its ${route.stopCount} stop(s) and ${route.scheduleCount} schedule(s) and all its fares. ` +
      'This cannot be undone.\n\nTip: use Deactivate if you only want to hide the route.';
    if (!window.confirm(message)) return;
    try {
      setBusyId(route._id);
      const response = await deleteRoute(route._id);
      toast.success(response.message || 'Route deleted.');
      await loadRoutes();
    } catch (err) {
      toast.error(err.message || 'Could not delete the route.');
    } finally {
      setBusyId(null);
    }
  };

  if (managingId) {
    return <RouteManager routeId={managingId} onBack={() => setManagingId(null)} />;
  }

  const hasFilters = typeFilter !== 'all' || statusFilter !== 'all' || search !== '';

  const clearFilters = () => {
    setTypeFilter('all');
    setStatusFilter('all');
    setSearchInput('');
    setSearch('');
  };

  const tabs = [
    { id: 'routes', label: 'Routes' },
    { id: 'requests', label: pendingCount ? `Requests (${pendingCount} pending)` : 'Requests' },
    { id: 'tracking', label: 'Tracking' }
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-bold text-lg">Transport Management</h2>
          <p className="text-xs text-slate-500">
            Add Bus, Train and Launch routes, manage their stops, schedules and fares, review routes sent by users, and manage vehicle tracking.
          </p>
        </div>
        {view === 'routes' && <Button onClick={() => setFormState({ route: null })}>+ Add New Route</Button>}
      </div>

      <div className="flex gap-2 mb-5 border-b border-slate-100 pb-3 overflow-x-auto">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setView(item.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer ${
              view === item.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {view === 'requests' && <TransportRequestsReview onChanged={loadPendingCount} />}

      {view === 'tracking' && <TrackingManagement />}

      {view === 'routes' && (
        <>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={inputClass}
          aria-label="Filter by transport type"
        >
          <option value="all">All transport types</option>
          <option value="bus">Bus</option>
          <option value="train">Train</option>
          <option value="launch">Launch</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
          aria-label="Filter by status"
        >
          <option value="all">Active and inactive</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </select>

        <input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className={inputClass}
          placeholder="Search name, operator, place"
          aria-label="Search routes"
        />
      </div>

      {loading ? (
        <div className="py-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
          <p className="text-sm text-slate-500 mt-2">Loading routes...</p>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700 mb-3">{error}</p>
          <Button variant="outline" size="sm" onClick={loadRoutes}>
            Try Again
          </Button>
        </div>
      ) : routes.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No routes matched' : 'No transport routes yet'}
          description={
            hasFilters
              ? 'Try changing the filters or search text.'
              : 'Click "Add New Route" to create the first Bus, Train or Launch route.'
          }
          actionLabel={hasFilters ? 'Clear Filters' : 'Add New Route'}
          onAction={hasFilters ? clearFilters : () => setFormState({ route: null })}
        />
      ) : (
        <div className="space-y-3">
          {routes.map((route) => {
            const statusInfo = getDataStatusInfo(route.dataStatus);
            const duration = formatDuration(route.estimatedDurationMinutes);
            return (
              <div key={route._id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Badge variant="blue">{TYPE_LABELS[route.transportType]}</Badge>
                  <Badge variant={route.isActive ? 'green' : 'gray'}>
                    {route.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                </div>

                <h3 className="font-bold text-[#1E293B]">{route.name}</h3>
                <p className="text-sm text-slate-600">
                  {route.departureLocation} → {route.arrivalLocation}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {route.operator || 'Operator not listed'}
                  {duration && ` • ${duration}`}
                  {` • ${route.stopCount} stops • ${route.scheduleCount} schedules`}
                  {route.minFare !== null && route.minFare !== undefined && ` • from ${formatFare(route.minFare)}`}
                </p>

                <div className="flex flex-wrap gap-2 mt-3">
                  <Button size="sm" onClick={() => setManagingId(route._id)}>
                    Manage Stops, Schedules & Fares
                  </Button>
                  <button className={plainButton} onClick={() => setFormState({ route })}>
                    Edit
                  </button>
                  <button
                    className={plainButton}
                    disabled={busyId === route._id}
                    onClick={() => toggleActive(route)}
                  >
                    {route.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    className={dangerButton}
                    disabled={busyId === route._id}
                    onClick={() => removeRoute(route)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

        </>
      )}

      {formState && (
        <RouteFormModal
          route={formState.route}
          onClose={() => setFormState(null)}
          onSaved={loadRoutes}
        />
      )}
    </div>
  );
}