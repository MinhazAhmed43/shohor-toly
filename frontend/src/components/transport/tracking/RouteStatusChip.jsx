import StatusBadge from './StatusBadge';
import { DEFAULT_THRESHOLDS, formatAge } from '../../../services/trackingService';

// A small status label for a route card.
// It checks the age on this device too, so an old answer never keeps saying "LIVE GPS".
//   summary = one item of the status-summary API;  now = current time in milliseconds
export default function RouteStatusChip({ summary, thresholds = DEFAULT_THRESHOLDS, now }) {
  if (!summary || summary.state === 'unavailable') return null;

  let state = summary.state;
  const ageSeconds = summary.updatedAt ? Math.max(0, (now - new Date(summary.updatedAt).getTime()) / 1000) : null;

  // An "out of service" decision does not expire
  if (!summary.outOfService && ageSeconds !== null) {
    if (state === 'live_gps' && ageSeconds > thresholds.liveWindowSeconds) state = 'stale';
    if (state === 'verified_update' && ageSeconds > thresholds.manualFreshMinutes * 60) state = 'stale';
    if (state === 'stale' && ageSeconds > thresholds.staleHours * 3600) return null;
  }

  let detail = '';
  if (state === 'estimated') detail = 'Timetable only, not a real position';
  else if (state === 'stale') detail = `Last known information, ${formatAge(ageSeconds)}`;
  else if (summary.outOfService) detail = 'Out of service';
  else if (state === 'live_gps') detail = `${summary.vehicleCount} vehicle${summary.vehicleCount === 1 ? '' : 's'}, updated ${formatAge(ageSeconds)}`;
  else if (state === 'verified_update') detail = `${summary.message || 'Admin report'}, ${formatAge(ageSeconds)}`;

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <StatusBadge state={state} size="sm" />
      {detail && <span className="text-[11px] text-slate-500">{detail}</span>}
    </div>
  );
}