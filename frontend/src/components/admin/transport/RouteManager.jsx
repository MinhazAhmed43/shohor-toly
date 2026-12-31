import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import RouteFormModal from './RouteFormModal';
import StopsPanel from './StopsPanel';
import SchedulesPanel from './SchedulesPanel';
import FaresPanel from './FaresPanel';
import { getAdminRoute } from '../../../services/transportAdminService';
import {
  TYPE_LABELS,
  formatDuration,
  getDataStatusInfo
} from '../../../services/transportService';

// Manage ONE route: its stops, schedules and fares.
export default function RouteManager({ routeId, onBack }) {
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('stops');
  const [editOpen, setEditOpen] = useState(false);

  const load = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError('');
        const data = await getAdminRoute(routeId);
        setRoute(data);
      } catch (err) {
        setError(err.message || 'Could not load this route.');
      } finally {
        setLoading(false);
      }
    },
    [routeId]
  );

  useEffect(() => {
    load();
  }, [load]);

  const refresh = () => load(true);

  const backButton = (
    <button
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-4 cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" /> Back to all routes
    </button>
  );

  if (loading) {
    return (
      <div>
        {backButton}
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#2563EB] mx-auto" />
        </div>
      </div>
    );
  }

  if (error || !route) {
    return (
      <div>
        {backButton}
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700">{error || 'Route not found.'}</p>
        </div>
      </div>
    );
  }

  const statusInfo = getDataStatusInfo(route.dataStatus);
  const duration = formatDuration(route.estimatedDurationMinutes);

  const tabs = [
    { id: 'stops', label: `Stops (${route.stops.length})` },
    { id: 'schedules', label: `Schedules (${route.schedules.length})` },
    { id: 'fares', label: `Fares (${route.fares.length})` }
  ];

  return (
    <div>
      {backButton}

      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="blue">{TYPE_LABELS[route.transportType]}</Badge>
              <Badge variant={route.isActive ? 'green' : 'gray'}>
                {route.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            </div>
            <h2 className="font-bold text-lg text-[#1E293B]">{route.name}</h2>
            <p className="text-sm text-slate-600">
              {route.departureLocation} → {route.arrivalLocation}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {route.operator || 'Operator not listed'} • {duration || 'Duration not listed'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            Edit Route Details
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex gap-2 mb-5 border-b border-slate-100 pb-3 overflow-x-auto">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer ${
                tab === item.id ? 'bg-[#2563EB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'stops' && <StopsPanel route={route} onChanged={refresh} />}
        {tab === 'schedules' && <SchedulesPanel route={route} onChanged={refresh} />}
        {tab === 'fares' && <FaresPanel route={route} onChanged={refresh} />}
      </div>

      {editOpen && (
        <RouteFormModal route={route} onClose={() => setEditOpen(false)} onSaved={refresh} />
      )}
    </div>
  );
}