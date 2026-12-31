import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getMap } from '../../services/neighborhoodService';

const LABELS = {
  hospital: 'Hospital', clinic: 'Clinic', pharmacy: 'Pharmacy', school: 'School',
  mosque: 'Mosque', market: 'Market', park: 'Park', transport: 'Transport stop'
};

export default function LocalServices({ id, slug }) {
  const [places, setPlaces] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setPlaces(null);
    setError('');
    getMap(id)
      .then((res) => { if (!ignore) setPlaces(res.data.places); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [id]);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
      <div className="flex justify-between">
        <h2 className="font-bold text-sm">Local services</h2>
        <Link to={`/neighborhoods/${slug}/map`} className="text-xs text-blue-700">See map</Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {!places && !error && <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />}
      {places?.length === 0 && <p className="text-sm text-slate-500">No local services added yet.</p>}
      <ul className="space-y-1 text-sm text-slate-700">
        {places?.slice(0, 8).map((p) => (
          <li key={`${p.source}-${p._id}`} className="flex justify-between gap-2">
            {p.source === 'business'
              ? <Link to={`/businesses/${p.slug}`} className="text-blue-700">{p.name}</Link>
              : <span>{p.name}</span>}
            <span className="text-xs text-slate-500">{LABELS[p.category]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}