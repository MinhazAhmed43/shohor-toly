import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bus, Loader2 } from 'lucide-react';
import TransportCard from './TransportCard';
import { fetchTransportRoutes } from '../../services/transportService';

// "Public Transport Hub" block shown on the Home page (real routes only, no sample data)
export default function TransportPreviewSection() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await fetchTransportRoutes();
        if (!cancelled) setRoutes(data.slice(0, 2));
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load transport routes.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
      <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Bus className="w-5 h-5 text-[#2563EB]" />
              <h2 className="text-xl sm:text-2xl font-bold">Public Transport Hub</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Compare Bus, Train & Launch routes, schedules and fares around Narayanganj.
            </p>
          </div>
          <Link
            to="/transport"
            className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 self-start"
          >
            Search All Routes
          </Link>
        </div>

        {loading ? (
          <div className="py-8 text-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] mx-auto" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">{error}</p>
        ) : routes.length === 0 ? (
          <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-5 text-center">
            No transport routes have been added yet. Check back soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {routes.map((route) => (
              <TransportCard key={route._id} route={route} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}