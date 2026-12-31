import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Loader2, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../../common/Modal';
import Badge from '../../common/Badge';
import Button from '../../common/Button';
import StatusBadge from '../../transport/tracking/StatusBadge';
import FormField, { inputClass } from './FormField';
import VehicleFormModal from './VehicleFormModal';
import ManualUpdateFormModal from './ManualUpdateFormModal';
import DeviceKeyModal from './DeviceKeyModal';
import {
  correctManualUpdate,
  getVehicle,
  getVehicleHistory,
  revokeDeviceKey,
  rotateDeviceKey,
  setVehicleStatus
} from '../../../services/trackingAdminService';
import { MANUAL_STATUS_LABELS, formatAge, formatDhakaTime } from '../../../services/trackingService';
import { TYPE_LABELS } from '../../../services/transportService';

const smallButton =
  'px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50 border-slate-200 text-slate-700 hover:bg-slate-50';
const dangerButton =
  'px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-50 border-red-200 text-red-600 hover:bg-red-50';

function describeUpdate(update) {
  if (update.source === 'gps') {
    const speed = update.speedKmh !== null && update.speedKmh !== undefined ? `, ${Math.round(update.speedKmh)} km/h` : '';
    return `GPS position ${Number(update.latitude).toFixed(5)}, ${Number(update.longitude).toFixed(5)}${speed}`;
  }
  let text = MANUAL_STATUS_LABELS[update.status] || update.status;
  if (update.stopName) text += `: ${update.stopName}`;
  if (update.delayMinutes) text += ` (about ${update.delayMinutes} min)`;
  return text;
}

// One vehicle: status, actions, GPS device key and the history of updates.
export default function VehicleDetailPanel({ vehicleId, routes, onBack }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [historyFilter, setHistoryFilter] = useState({ source: 'all', includeVoided: true, page: 1 });
  const [history, setHistory] = useState({ items: [], pagination: null });
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyVersion, setHistoryVersion] = useState(0);

  const [editOpen, setEditOpen] = useState(false);
  const [manualModal, setManualModal] = useState(null); // { update } while open
  const [voidTarget, setVoidTarget] = useState(null);
  const [voidReason, setVoidReason] = useState('');
  const [voidError, setVoidError] = useState('');
  const [newKey, setNewKey] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadDetail = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        setError('');
        setDetail(await getVehicle(vehicleId));
      } catch (err) {
        setError(err.message || 'Could not load this vehicle.');
      } finally {
        setLoading(false);
      }
    },
    [vehicleId]
  );

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    let cancelled = false;
    setHistoryLoading(true);
    getVehicleHistory(vehicleId, {
      page: historyFilter.page,
      limit: 15,
      source: historyFilter.source,
      includeVoided: historyFilter.includeVoided ? 'true' : 'false'
    })
      .then((response) => {
        if (!cancelled) setHistory({ items: response.data, pagination: response.pagination });
      })
      .catch((err) => {
        if (!cancelled) {
          setHistory({ items: [], pagination: null });
          toast.error(err.message || 'Could not load the history.');
        }
      })
      .finally(() => {
        if (!cancelled) setHistoryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [vehicleId, historyFilter, historyVersion]);

  const reloadAll = () => {
    loadDetail(true);
    setHistoryVersion((version) => version + 1);
  };

  const runAction = async (action, successFallback) => {
    try {
      setBusy(true);
      const response = await action();
      toast.success(response?.message || successFallback);
      reloadAll();
      return response;
    } catch (err) {
      toast.error(err.message || 'The action failed.');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const backButton = (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-4 cursor-pointer"
    >
      <ArrowLeft className="w-4 h-4" /> Back to all vehicles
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

  if (error || !detail) {
    return (
      <div>
        {backButton}
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <AlertTriangle className="w-6 h-6 text-red-600 mx-auto mb-2" />
          <p className="text-sm text-red-700">{error || 'Vehicle not found.'}</p>
        </div>
      </div>
    );
  }

  const { vehicle, status, sequence } = detail;
  const outOfService = vehicle.operationalStatus === 'out_of_service';
  const archived = !vehicle.isActive;
  const lastGps = vehicle.lastGps && vehicle.lastGps.recordedAt ? vehicle.lastGps : null;

  const confirmThen = (message, action, successText) => {
    if (window.confirm(message)) runAction(action, successText);
  };

  const submitVoid = async () => {
    if (voidReason.trim().length < 3) {
      setVoidError('Please write a short reason (at least 3 characters).');
      return;
    }
    try {
      setBusy(true);
      const response = await correctManualUpdate(voidTarget._id, { voided: true, voidReason: voidReason.trim() });
      toast.success(response.message || 'Update voided.');
      setVoidTarget(null);
      setVoidReason('');
      reloadAll();
    } catch (err) {
      setVoidError(err.message || 'Could not void the update.');
    } finally {
      setBusy(false);
    }
  };

  const createKey = async () => {
    const message = vehicle.hasDeviceKey
      ? 'Create a NEW device key? The old key will stop working immediately.'
      : 'Create a device key for this vehicle?';
    if (!window.confirm(message)) return;
    try {
      setBusy(true);
      setNewKey(await rotateDeviceKey(vehicle._id));
      loadDetail(true);
    } catch (err) {
      toast.error(err.message || 'Could not create the key.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      {backButton}

      {/* Header and status */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="blue">{TYPE_LABELS[vehicle.transportType]}</Badge>
              {outOfService && <Badge variant="red">Out of service</Badge>}
              {!vehicle.trackingEnabled && <Badge variant="gray">GPS tracking off</Badge>}
              {archived && <Badge variant="gray">Archived</Badge>}
            </div>
            <h2 className="font-bold text-lg text-[#1E293B]">{vehicle.vehicleCode}</h2>
            <p className="text-sm text-slate-600">
              {vehicle.registrationNumber || 'No registration number'} • Route: {vehicle.routeInfo?.name || '—'}
            </p>
          </div>
          <StatusBadge state={status.state} />
        </div>

        <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm">
          <p className="text-[#1E293B]">{status.message}</p>
          {status.sourceText && (
            <p className="text-xs text-slate-500 mt-1">
              Source: <span className="font-semibold">{status.sourceText}</span>
            </p>
          )}
          {status.updatedAt && (
            <p className="text-xs text-slate-500">
              Last update: {formatDhakaTime(status.updatedAt)} ({formatAge(status.ageSeconds)} when this page was loaded)
            </p>
          )}
          <p className="text-xs text-slate-400 mt-1">This is what the public sees. Times are Bangladesh time.</p>
        </div>

        <div className="flex flex-wrap gap-2 mt-4">
          <Button size="sm" disabled={archived || busy} onClick={() => setManualModal({ update: null })}>
            + Manual Status Update
          </Button>
          <button
            type="button"
            className={outOfService ? smallButton : dangerButton}
            disabled={archived || busy}
            onClick={() =>
              outOfService
                ? confirmThen(
                    'Return this vehicle to service?',
                    () => setVehicleStatus(vehicle._id, { operationalStatus: 'in_service' }),
                    'Vehicle returned to service.'
                  )
                : confirmThen(
                    'Mark this vehicle OUT OF SERVICE? The public will see this, GPS positions will be refused and its position will be hidden.',
                    () => setVehicleStatus(vehicle._id, { operationalStatus: 'out_of_service' }),
                    'Vehicle marked out of service.'
                  )
            }
          >
            {outOfService ? 'Return to Service' : 'Mark Out of Service'}
          </button>
          <button
            type="button"
            className={smallButton}
            disabled={busy}
            onClick={() =>
              confirmThen(
                vehicle.trackingEnabled
                  ? 'Switch GPS tracking OFF for this vehicle? New GPS positions will be refused and old ones are no longer shown.'
                  : 'Switch GPS tracking ON for this vehicle?',
                () => setVehicleStatus(vehicle._id, { trackingEnabled: !vehicle.trackingEnabled }),
                'Tracking setting changed.'
              )
            }
          >
            {vehicle.trackingEnabled ? 'Disable GPS Tracking' : 'Enable GPS Tracking'}
          </button>
          <button type="button" className={smallButton} disabled={busy} onClick={() => setEditOpen(true)}>
            Edit Vehicle
          </button>
          <button
            type="button"
            className={archived ? smallButton : dangerButton}
            disabled={busy}
            onClick={() =>
              confirmThen(
                archived
                  ? 'Restore this vehicle?'
                  : 'Archive this vehicle? It is hidden from the public and cannot send GPS. All its history is kept.',
                () => setVehicleStatus(vehicle._id, { isActive: archived }),
                archived ? 'Vehicle restored.' : 'Vehicle archived.'
              )
            }
          >
            {archived ? 'Restore Vehicle' : 'Archive Vehicle'}
          </button>
        </div>

        {outOfService && (
          <p className="text-xs text-slate-500 mt-2">
            While the vehicle is out of service, other manual updates are blocked. Use &quot;Return to Service&quot; first.
          </p>
        )}
      </div>

      {/* GPS device */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-4">
        <h3 className="font-bold text-sm mb-2">GPS device</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-500">Device key</p>
            {vehicle.hasDeviceKey ? (
              <>
                <p className="font-semibold text-[#1E293B]">Set (ends with {vehicle.deviceKeyHint})</p>
                <p className="text-xs text-slate-500">
                  Created {formatDhakaTime(vehicle.deviceKeyCreatedAt)} • Last used{' '}
                  {vehicle.deviceKeyLastUsedAt ? formatDhakaTime(vehicle.deviceKeyLastUsedAt) : 'never'}
                </p>
              </>
            ) : (
              <p className="font-semibold text-[#1E293B]">No key. This vehicle cannot send GPS.</p>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              <button type="button" className={smallButton} disabled={archived || busy} onClick={createKey}>
                {vehicle.hasDeviceKey ? 'Replace Key' : 'Create Key'}
              </button>
              {vehicle.hasDeviceKey && (
                <button
                  type="button"
                  className={dangerButton}
                  disabled={busy}
                  onClick={() =>
                    confirmThen(
                      'Revoke the device key? The GPS device will stop working until you create a new key.',
                      () => revokeDeviceKey(vehicle._id),
                      'Device key revoked.'
                    )
                  }
                >
                  Revoke Key
                </button>
              )}
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs text-slate-500">Last GPS position received</p>
            {lastGps ? (
              <>
                <p className="font-semibold text-[#1E293B]">
                  {lastGps.latitude.toFixed(5)}, {lastGps.longitude.toFixed(5)}
                </p>
                <p className="text-xs text-slate-500">
                  {formatDhakaTime(lastGps.recordedAt)} ({formatAge(Math.max(0, (Date.now() - new Date(lastGps.recordedAt).getTime()) / 1000))})
                </p>
              </>
            ) : (
              <p className="font-semibold text-[#1E293B]">No GPS position received yet</p>
            )}
          </div>
        </div>
      </div>

      {/* History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <h3 className="font-bold text-sm">Tracking history</h3>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={historyFilter.source}
              onChange={(event) => setHistoryFilter((current) => ({ ...current, source: event.target.value, page: 1 }))}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[#2563EB]"
              aria-label="Filter history by source"
            >
              <option value="all">GPS and manual</option>
              <option value="gps">GPS only</option>
              <option value="manual">Manual updates only</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={historyFilter.includeVoided}
                onChange={(event) => setHistoryFilter((current) => ({ ...current, includeVoided: event.target.checked, page: 1 }))}
              />
              Show voided
            </label>
          </div>
        </div>

        {historyLoading ? (
          <div className="py-8 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] mx-auto" />
          </div>
        ) : history.items.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">No updates yet.</p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="text-left font-semibold px-3 py-2.5">Time</th>
                  <th className="text-left font-semibold px-3 py-2.5">Source</th>
                  <th className="text-left font-semibold px-3 py-2.5">What was reported</th>
                  <th className="text-left font-semibold px-3 py-2.5">By</th>
                  <th className="text-right font-semibold px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.items.map((update) => (
                  <tr key={update._id} className={`border-t border-slate-100 align-top ${update.voided ? 'bg-slate-50 text-slate-400' : ''}`}>
                    <td className="px-3 py-2.5 whitespace-nowrap">{formatDhakaTime(update.recordedAt)}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant={update.source === 'gps' ? 'green' : 'blue'}>{update.source === 'gps' ? 'GPS' : 'Manual'}</Badge>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={update.voided ? 'line-through' : 'text-[#1E293B]'}>{describeUpdate(update)}</span>
                      {update.note && <span className="block text-xs text-slate-500">Note: {update.note}</span>}
                      {update.editCount > 0 && <span className="block text-xs text-slate-500">Corrected {update.editCount} time(s)</span>}
                      {update.voided && <span className="block text-xs text-red-600">Voided: {update.voidReason}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs">{update.source === 'gps' ? 'GPS device' : update.updatedBy?.name || '—'}</td>
                    <td className="px-3 py-2.5">
                      {update.source === 'manual' && !update.voided && (
                        <div className="flex justify-end gap-1.5">
                          <button type="button" className={smallButton} onClick={() => setManualModal({ update })}>
                            Correct
                          </button>
                          <button
                            type="button"
                            className={dangerButton}
                            onClick={() => {
                              setVoidTarget(update);
                              setVoidReason('');
                              setVoidError('');
                            }}
                          >
                            Void
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {history.pagination && history.pagination.pages > 1 && (
          <div className="flex items-center justify-between mt-3 text-xs text-slate-600">
            <span>
              Page {history.pagination.page} of {history.pagination.pages} ({history.pagination.total} records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className={smallButton}
                disabled={historyFilter.page <= 1}
                onClick={() => setHistoryFilter((current) => ({ ...current, page: current.page - 1 }))}
              >
                Previous
              </button>
              <button
                type="button"
                className={smallButton}
                disabled={historyFilter.page >= history.pagination.pages}
                onClick={() => setHistoryFilter((current) => ({ ...current, page: current.page + 1 }))}
              >
                Next
              </button>
            </div>
          </div>
        )}
        <p className="text-xs text-slate-400 mt-3">
          GPS positions are removed automatically after 30 days. Manual updates are kept. A voided update stays here
          but is ignored in the public status.
        </p>
      </div>

      {editOpen && (
        <VehicleFormModal vehicle={vehicle} routes={routes} onClose={() => setEditOpen(false)} onSaved={reloadAll} />
      )}

      {manualModal && (
        <ManualUpdateFormModal
          vehicle={vehicle}
          sequence={sequence}
          update={manualModal.update}
          onClose={() => setManualModal(null)}
          onSaved={reloadAll}
        />
      )}

      {voidTarget && (
        <Modal isOpen onClose={() => setVoidTarget(null)} title="Void manual update">
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              &quot;{describeUpdate(voidTarget)}&quot; will be ignored in the public status. It stays in the history.
            </p>
            <FormField label="Reason" htmlFor="void-reason" required error={voidError}>
              <textarea
                id="void-reason"
                rows={3}
                maxLength={300}
                value={voidReason}
                onChange={(event) => {
                  setVoidReason(event.target.value);
                  setVoidError('');
                }}
                className={inputClass}
              />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setVoidTarget(null)} disabled={busy}>
                Cancel
              </Button>
              <Button onClick={submitVoid} disabled={busy}>
                {busy ? 'Saving...' : 'Void Update'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {newKey && <DeviceKeyModal deviceKey={newKey} vehicleCode={vehicle.vehicleCode} onClose={() => setNewKey(null)} />}
    </div>
  );
}