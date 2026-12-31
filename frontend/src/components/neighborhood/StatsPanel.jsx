import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats, getActivity } from '../../services/neighborhoodService';
import { useAuth } from '../../context/AuthContext';

const card = 'bg-white border border-slate-200 rounded-2xl p-4';
const STATS = [
  ['verifiedMembers', 'Verified members'], ['newMembers30Days', 'New (30 days)'],
  ['newMembersThisMonth', 'New this month'], ['posts', 'Posts'],
  ['upcomingEvents', 'Upcoming events'], ['resolvedHelp', 'Help resolved']
];
const SECTIONS = [
  ['notices', 'Notices', 'notices'], ['events', 'Upcoming events', 'events'],
  ['posts', 'Recent posts', 'feed'], ['helpRequests', 'Help requests', 'help'],
  ['lostFound', 'Lost & Found', 'lost-found']
];

export default function StatsPanel({ id, slug }) {
  const { isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setData(null);
    setError('');
    Promise.all([getStats(id), getActivity(id)])
      .then(([s, a]) => { if (!ignore) setData({ stats: s.data, activity: a.data }); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [id, isAuthenticated]);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />;

  const sections = SECTIONS.filter(([key]) => data.activity[key].length);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {STATS.map(([key, label]) => (
          <div key={key} className={card}>
            <p className="text-2xl font-bold text-slate-900">{data.stats[key]}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      {!sections.length && <p className="text-sm text-slate-500">No recent activity yet.</p>}
      {sections.map(([key, title, path]) => (
        <section key={key} className={card}>
          <div className="flex justify-between mb-2">
            <h3 className="font-bold text-sm">{title}</h3>
            <Link to={`/neighborhoods/${slug}/${path}`} className="text-xs text-blue-700">See all</Link>
          </div>
          <ul className="space-y-1 text-sm text-slate-700">
            {data.activity[key].map((item) => <li key={item._id}>{item.title || item.content}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}