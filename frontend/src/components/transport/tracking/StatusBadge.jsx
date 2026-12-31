// The five transport status labels. They always use the same words and colours,
// so a user can tell GPS, admin reports and timetable estimates apart.
export const STATE_META = {
  live_gps: {
    label: 'LIVE GPS',
    badge: 'bg-green-100 text-green-800 border-green-300',
    dot: 'bg-green-600',
    meaning: 'A GPS device on the vehicle sent its position in the last 2 minutes.'
  },
  verified_update: {
    label: 'VERIFIED UPDATE',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    dot: 'bg-blue-600',
    meaning: 'A Shohor Toly admin reported this by hand, recently.'
  },
  estimated: {
    label: 'ESTIMATED',
    badge: 'bg-amber-100 text-amber-900 border-amber-300',
    dot: 'bg-amber-500',
    meaning: 'Taken from the timetable only. It does not tell where the vehicle is.'
  },
  stale: {
    label: 'STALE',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
    dot: 'bg-orange-500',
    meaning: 'The last information is old. It is the last known place, not the current one.'
  },
  unavailable: {
    label: 'UNAVAILABLE',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    dot: 'bg-slate-400',
    meaning: 'There is no current status information.'
  }
};

export default function StatusBadge({ state, size = 'md' }) {
  const meta = STATE_META[state] || STATE_META.unavailable;
  const sizeClass = size === 'sm' ? 'text-[10px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold tracking-wide ${sizeClass} ${meta.badge}`}
    >
      <span className={`inline-block w-2 h-2 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}