import { useCallback, useEffect, useState } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import EmptyState from '../../common/EmptyState';
import StatusBadge from '../../transport/tracking/StatusBadge';
import VehicleFormModal from './VehicleFormModal';
import VehicleDetailPanel from './VehicleDetailPanel';
import DeviceKeyModal from './DeviceKeyModal';
import { inputClass } from './FormField';
import { listAdminRoutes } from '../../../services/transportAdminService';
import { listVehicles } from '../../../services/trackingAdminService';
import { formatAge, formatDhakaTime } from '../../../services/trackingService';
import { TYPE_LABELS } from '../../../services/transportService';

const PAGE_SIZE = 20;

// "Tracking" tab of Transport Management: register vehicles and see their status.
export default function TrackingManagement() {
  const [routes, setRoutes] = useState([]);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('active');
  const [routeFilter, setRouteFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [managingId, setManagingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [issuedKey, setIssuedKey] = useState(null); // { deviceKey, vehicleCode }

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    listAdminRoutes()
      .then(setRoutes)
      .catch(() => setRoutes([]));
  }, []);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await listVehicles({
        status: statusFilter,
        routeId: routeFilter,
        search,
        page,
        limit: PAGE_SIZE
      });
      setRows(response.data);
      setPagination(response.pagination);
    } catch (err) {
      setError(err.message || 'Could not load the vehicles.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, routeFilter, search, page]);

  useEffect(() => {
    if (!managingId) load();
  }, [managingId, load]);

  if (managingId) {
    return <VehicleDetailPanel vehicleId={managingId} routes={routes} onBack={() => setManagingId(null)} />;
  }

  const hasFilters = statusFilter !== 'active' || routeFilter !== 'all' || search !== '';

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <p className="text-xs text-slate-500 max-w-xl">
          Register buses, trains and launches, connect a GPS device (optional), and record verified manual status
          updates. The public sees GPS, manual and timetable information under different labels.
        </p>
        <Button onClick={() => setFormOpen(true)}>+ Register Vehicle</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
          aria-label="Filter by vehicle state"
        >
          <option value="active">Active vehicles</option>
          <option value="archived">Archived vehicles</option>
          <option value="all">All vehicles</option>
        </select>

        <select
          value={routeFilter}
          onChange={(event) => {
            setRouteFilter(event.target.value);
            setPage(1);
          }}
          className={inputClass}
          aria-label="Filter by route"
        >
          <option value="all">All routes</option>
          {routes.map((route) => (
            <option key={route._id} value={route._id}>
              {route.name}
            </option>
          ))}
        </select>

        <input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className={inputClass}
          placeholder="Search vehicle code or registration"
          aria-label="Search vehicles"
        />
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
      ) : rows.length === 0 ? (
        <EmptyState
          title={hasFilters ? 'No vehicles matched' : 'No vehicles registered yet'}
          description={
            hasFilters
              ? 'Try changing the filters or the search text.'
              : 'Register the first vehicle to record its status or connect a GPS device.'
          }
          actionLabel={hasFilters ? 'Clear Filters' : 'Register Vehicle'}
          onAction={
            hasFilters
              ? () => {
                  setStatusFilter('active');
                  setRouteFilter('all');
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }
              : () => setFormOpen(true)
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {rows.map(({ vehicle, status }) => (
              <div key={vehicle._id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <Badge variant="blue">{TYPE_LABELS[vehicle.transportType]}</Badge>
                  <StatusBadge state={status.state} size="sm" />
                  {vehicle.operationalStatus === 'out_of_service' && <Badge variant="red">Out of service</Badge>}
                  {!vehicle.trackingEnabled && <Badge variant="gray">GPS off</Badge>}
                  {!vehicle.isActive && <Badge variant="gray">Archived</Badge>}
                  <Badge variant={vehicle.hasDeviceKey ? 'green' : 'gray'}>
                    {vehicle.hasDeviceKey ? 'Device key set' : 'No device key'}
                  </Badge>
                </div>
                <h3 className="font-bold text-[#1E293B]">
                  {vehicle.vehicleCode}
                  {vehicle.registrationNumber && <span className="font-normal text-slate-500"> • {vehicle.registrationNumber}</span>}
                </h3>
                <p className="text-sm text-slate-600">{vehicle.routeInfo?.name || 'Route not found'}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {status.updatedAt
                    ? `${status.message} • ${status.sourceText}, ${formatDhakaTime(status.updatedAt)} (${formatAge(status.ageSeconds)})`
                    : 'No GPS or manual update recorded recently.'}
                </p>
                <div className="mt-3">
                  <Button size="sm" onClick={() => setManagingId(vehicle._id)}>
                    Open
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-4 text-xs text-slate-600">
              <span>
                Page {pagination.page} of {pagination.pages} ({pagination.total} vehicles)
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page >= pagination.pages} onClick={() => setPage((current) => current + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {formOpen && (
        <VehicleFormModal
          routes={routes}
          onClose={() => setFormOpen(false)}
          onSaved={(result) => {
            load();
            if (result.deviceKey) {
              setIssuedKey({ deviceKey: result.deviceKey, vehicleCode: result.vehicle?.vehicleCode || '' });
            }
          }}
        />
      )}

      {issuedKey && (
        <DeviceKeyModal
          deviceKey={issuedKey.deviceKey}
          vehicleCode={issuedKey.vehicleCode}
          onClose={() => setIssuedKey(null)}
        />
      )}
    </div>
  );
}