const colors = {
  approved: 'bg-green-100 text-green-800', active: 'bg-green-100 text-green-800',
  pending: 'bg-amber-100 text-amber-800', rejected: 'bg-red-100 text-red-800'
};

export default function StatusBadge({ status }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold capitalize ${colors[status] || 'bg-slate-200 text-slate-700'}`}>
      {status}
    </span>
  );
}