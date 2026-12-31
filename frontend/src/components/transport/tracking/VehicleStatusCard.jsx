import { MapPin } from 'lucide-react';
import StatusBadge from './StatusBadge';
import {
  MANUAL_STATUS_LABELS,
  applyClientFreshness,
  formatAge,
  formatDhakaTime
} from '../../../services/trackingService';
import { TYPE_LABELS } from '../../../services/transportService';

const Row = ({ label, children }) => (
  <div className="flex flex-wrap gap-x-2 text-xs sm:text-sm">
    <span className="text-slate-500 shrink-0">{label}</span>
    <span className="text-[#1E293B] font-medium">{children}</span>
  </div>
);

// One vehicle: its status label, where the information comes from and when it was received.
//   item = { vehicle, status } from the status API
export default function VehicleStatusCard({ item, fetchedAt, now, thresholds, selected, onSelect, canShowOnMap }) {
  const status = applyClientFreshness(item.status, fetchedAt, now, thresholds);
  const { vehicle } = item;
  const gps = status.gps;
  const manual = status.manual;

  return (
    <div
      className={`rounded-xl border p-4 bg-white ${selected ? 'border-[#2563EB] ring-1 ring-[#2563EB]' : 'border-slate-200'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-[#1E293B]">{vehicle.vehicleCode}</p>
          <p className="text-xs text-slate-500">
            {TYPE_LABELS[vehicle.transportType] || vehicle.transportType}
            {vehicle.registrationNumber && ` • ${vehicle.registrationNumber}`}
          </p>
        </div>
        <StatusBadge state={status.state} />
      </div>

      <p className="text-sm text-[#1E293B] mt-3">{status.message}</p>

      {status.sourceText && (
        <p className="text-xs text-slate-500 mt-1">
          Source: <span className="font-semibold">{status.sourceText}</span>
        </p>
      )}

      {(status.state === 'stale' || status.downgraded) && (
        <p className="text-xs text-orange-800 bg-orange-50 border border-orange-200 rounded-lg p-2.5 mt-3">
          This information is old. It is NOT the vehicle&apos;s current position.
        </p>
      )}

      {status.state === 'estimated' && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5 mt-3">
          This comes from the timetable. We do not know where the vehicle is right now.
        </p>
      )}

      <div className="mt-3 space-y-1">
        {status.updatedAt && (
          <Row label="Last update:">
            {formatDhakaTime(status.updatedAt, now)} ({formatAge(status.ageSeconds)})
          </Row>
        )}
        {status.stop && <Row label="Reported stop:">{status.stop.name}</Row>}
        {status.nextStop && (
          <Row label="Next stop:">
            {status.nextStop.name} <span className="text-xs text-slate-500 font-normal">(by route order, from the admin report)</span>
          </Row>
        )}
        {status.delayMinutes ? <Row label="Delay:">about {status.delayMinutes} minutes</Row> : null}
        {status.note && <Row label="Admin note:">{status.note}</Row>}

        {gps && (
          <>
            <Row label={gps.isLive ? 'GPS position:' : 'Last known GPS position (not current):'}>
              {gps.latitude.toFixed(5)}, {gps.longitude.toFixed(5)}
            </Row>
            {gps.speedKmh !== null && <Row label="Speed:">{Math.round(gps.speedKmh)} km/h</Row>}
            {gps.accuracyMeters !== null && <Row label="Accuracy:">about {Math.round(gps.accuracyMeters)} m</Row>}
            {!gps.isLive && <Row label="GPS received:">{formatAge(gps.ageSeconds)}</Row>}
          </>
        )}

        {manual && status.state === 'live_gps' && (
          <Row label="Separate admin report:">
            {manual.message} <span className="text-xs text-slate-500 font-normal">({formatAge(manual.ageSeconds)})</span>
          </Row>
        )}
        {manual && status.state !== 'live_gps' && status.source !== 'manual' && (
          <Row label="Older admin report:">
            {MANUAL_STATUS_LABELS[manual.status] || manual.status}
            {manual.stop ? ` at ${manual.stop.name}` : ''} ({formatAge(manual.ageSeconds)})
          </Row>
        )}
      </div>

      {canShowOnMap && (
        <button
          type="button"
          onClick={() => onSelect(vehicle._id)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5" />
          {selected ? 'Shown on the map' : 'Show on the map'}
        </button>
      )}
    </div>
  );
}