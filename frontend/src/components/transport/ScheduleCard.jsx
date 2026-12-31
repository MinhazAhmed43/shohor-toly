import Badge from '../common/Badge';
import {
  WEEKDAYS,
  formatTime,
  getDataStatusInfo,
  getScheduleStatusInfo
} from '../../services/transportService';

const formatDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

// One real schedule record.
// showArrival = false hides the arrival time (it belongs to the end of the whole route).
// timeNote = small explanation under the time.
export default function ScheduleCard({ schedule, route, showArrival = true, timeNote = '' }) {
  const statusInfo = getScheduleStatusInfo(schedule.status);
  const dataInfo = getDataStatusInfo(schedule.dataStatus);
  const differsFromRoute =
    schedule.departureLocation !== route.departureLocation || schedule.destination !== route.arrivalLocation;
  const validFrom = formatDate(schedule.effectiveFrom);
  const validUntil = formatDate(schedule.effectiveUntil);
  const notRunning = schedule.runsOnDate === false;

  return (
    <div className={`border rounded-xl p-4 ${notRunning ? 'border-slate-200 bg-slate-50 opacity-80' : 'border-slate-200'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-lg font-bold text-[#1E293B]">{formatTime(schedule.departureTime)}</span>
          {showArrival && schedule.arrivalTime && (
            <span className="text-xs text-slate-500">arrives {formatTime(schedule.arrivalTime)}</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {schedule.runsOnDate === true && <Badge variant="green">Runs on your date</Badge>}
          {notRunning && <Badge variant="gray">Does not run on your date</Badge>}
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          <Badge variant={dataInfo.variant}>{dataInfo.label}</Badge>
        </div>
      </div>

      {timeNote && <p className="text-xs text-slate-500 mt-1">{timeNote}</p>}

      {differsFromRoute && (
        <p className="text-xs text-slate-600 mt-1">
          {schedule.departureLocation} → {schedule.destination}
        </p>
      )}

      <div className="flex flex-wrap gap-1.5 mt-3">
        {WEEKDAYS.map((day) => {
          const runs = (schedule.operatingDays || []).includes(day.id);
          return (
            <span
              key={day.id}
              title={day.label}
              className={`px-2 py-0.5 rounded-md text-xs font-semibold ${
                runs ? 'bg-blue-50 text-[#2563EB]' : 'bg-slate-100 text-slate-300 line-through'
              }`}
            >
              {day.short}
            </span>
          );
        })}
      </div>

      {(validFrom || validUntil) && (
        <p className="text-xs text-slate-500 mt-2">
          Valid {validFrom ? `from ${validFrom}` : ''} {validUntil ? `until ${validUntil}` : ''}
        </p>
      )}
      {schedule.notes && <p className="text-xs text-slate-500 mt-2">{schedule.notes}</p>}
    </div>
  );
}