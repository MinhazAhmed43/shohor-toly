import { useEffect, useState } from 'react';
import { getAdminStats, platformStats } from '../../services/neighborhoodService';

const card = 'bg-white border border-slate-200 rounded-2xl p-4';
const label = (key) => key.replace(/_/g, ' ');

function Bars({ title, rows }) {
  const max = Math.max(1, ...rows.map(([, value]) => value));
  return (
    <section className={card}>
      <h3 className="font-bold text-sm mb-2">{title}</h3>
      {!rows.length && <p className="text-sm text-slate-500">No data yet.</p>}
      <ul className="space-y-2">
        {rows.map(([name, value]) => (
          <li key={name} className="text-xs text-slate-700">
            <div className="flex justify-between capitalize">
              <span>{label(name)}</span>
              <span className="font-semibold">{value}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100">
              <div className="h-2 rounded-full bg-blue-600" style={{ width: `${(value / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Without neighborhoodId it shows platform-wide statistics (Main Admin only)
export default function AdminStatsPanel({ neighborhoodId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setData(null);
    setError('');
    (neighborhoodId ? getAdminStats(neighborhoodId) : platformStats())
      .then((res) => { if (!ignore) setData(res.data); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [neighborhoodId]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <div className="h-40 rounded-2xl bg-slate-100 animate-pulse" />;

  const summary = [
    ['Pending requests', data.memberships.pending],
    ['Approved members', data.memberships.approved],
    ['Local admins', data.activeLocalAdmins],
    ['Posts (30 days)', data.posts30Days],
    ['Upcoming events', data.upcomingEvents],
    ['Reviews (30 days)', data.membershipReviews30Days]
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {summary.map(([name, value]) => (
          <div key={name} className={card}>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500">{name}</p>
          </div>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Bars title="New members by month" rows={data.growth.map((g) => [g.month, g.total])} />
        <Bars title="Memberships" rows={Object.entries(data.memberships)} />
        <Bars title="Help requests" rows={Object.entries(data.helpByStatus)} />
        <Bars title="Lost & Found" rows={Object.entries(data.lostFoundByStatus)} />
        <Bars title="Reports" rows={Object.entries(data.reportsByStatus)} />
      </div>
      <section className={card}>
        <h3 className="font-bold text-sm mb-2">Local Admin activity (30 days)</h3>
        {!data.adminActivity?.length && <p className="text-sm text-slate-500">No Local Admin yet.</p>}
        <ul className="space-y-2 text-sm text-slate-700">
          {data.adminActivity?.map((a) => (
            <li key={a.id}>
              <p className="font-semibold">{a.name}{!neighborhoodId && ` (${a.neighborhood})`}</p>
              <p className="text-xs text-slate-500">
                Member reviews: {a.reviews}, notices: {a.notices}, reports handled: {a.reports}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}