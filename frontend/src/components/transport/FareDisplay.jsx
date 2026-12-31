import Badge from '../common/Badge';
import {
  PASSENGER_CATEGORY_LABELS,
  formatFare,
  getDataStatusInfo,
  worstDataStatus
} from '../../services/transportService';

export const FARE_UNAVAILABLE_TEXT = 'Fare information is currently unavailable.';

// Shows the real fare records of one stop pair. Never guesses a fare.
// compact = a short one-line version for result cards.
export default function FareDisplay({ fares, compact = false }) {
  if (!Array.isArray(fares) || fares.length === 0) {
    return <p className="text-xs text-slate-500">{FARE_UNAVAILABLE_TEXT}</p>;
  }

  const status = worstDataStatus(fares);
  const statusInfo = getDataStatusInfo(status);

  if (compact) {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {fares.map((fare) => (
          <span key={fare._id} className="text-xs text-slate-500">
            {PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'}{' '}
            <span className="text-base font-bold text-[#16A34A]">{formatFare(fare.fare)}</span>
          </span>
        ))}
        {status !== 'verified' && <Badge variant={statusInfo.variant}>Fare {statusInfo.label.toLowerCase()}</Badge>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {fares.map((fare) => {
        const info = getDataStatusInfo(fare.dataStatus);
        return (
          <div
            key={fare._id}
            className="flex flex-wrap items-center justify-between gap-2 bg-green-50/70 border border-green-100 rounded-lg px-3 py-2"
          >
            <div>
              <span className="text-xs text-slate-500">
                {PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'}
              </span>
              {fare.notes && <span className="block text-xs text-slate-500">{fare.notes}</span>}
            </div>
            <div className="flex items-center gap-2">
              {fare.dataStatus !== 'verified' && <Badge variant={info.variant}>{info.label}</Badge>}
              <span className="text-lg font-bold text-[#16A34A]">{formatFare(fare.fare)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}