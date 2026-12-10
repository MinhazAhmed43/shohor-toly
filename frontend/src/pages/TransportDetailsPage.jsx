import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Bus, Train, Ship, Clock, MapPin, Bookmark, Info } from 'lucide-react';
import { MOCK_TRANSPORT } from '../utils/mockData';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

export default function TransportDetailsPage() {
  const { id } = useParams();
  const { savedRoutes, toggleSaveItem } = useApp();
  const route = MOCK_TRANSPORT.find((r) => r.id === id) || MOCK_TRANSPORT[0];
  const isSaved = savedRoutes.includes(route.id);

  const iconMap = {
    Bus: <Bus className="w-6 h-6 text-[#2563EB]" />,
    Train: <Train className="w-6 h-6 text-[#16A34A]" />,
    Launch: <Ship className="w-6 h-6 text-[#F59E0B]" />
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to="/transport"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Transport Hub
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
              {iconMap[route.type]}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="blue">{route.type}</Badge>
                <Badge variant="orange">{route.status} (UI Preview)</Badge>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1E293B] mt-1">{route.name}</h1>
              <p className="text-xs text-slate-500">{route.operator} • {route.lastUpdated}</p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => toggleSaveItem('route', route.id, route.name)}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
            {isSaved ? 'Saved Route' : 'Save Route'}
          </Button>
        </div>

        {/* Journey Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-6 border-b border-slate-200">
          <div className="bg-slate-50 p-4 rounded-xl">
            <span className="text-xs text-slate-400 block">Starting Point</span>
            <span className="font-bold text-base text-[#1E293B]">{route.from}</span>
            <span className="text-xs text-[#2563EB] font-semibold block mt-0.5">
              Sample Departure: {route.departure}
            </span>
          </div>
          <div className="bg-slate-50 p-4 rounded-xl">
            <span className="text-xs text-slate-400 block">Destination</span>
            <span className="font-bold text-base text-[#1E293B]">{route.to}</span>
            <span className="text-xs text-slate-600 font-semibold block mt-0.5">
              Sample Arrival: {route.arrival}
            </span>
          </div>
          <div className="bg-green-50/70 p-4 rounded-xl border border-green-100">
            <span className="text-xs text-slate-500 block">Sample Fare & Duration</span>
            <span className="font-bold text-xl text-[#16A34A]">৳{route.fare}</span>
            <span className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
              <Clock className="w-3.5 h-3.5" /> {route.duration}
            </span>
          </div>
        </div>

        {/* Intermediate Stops Timeline */}
        <div className="py-6">
          <h2 className="font-bold text-base mb-4">Intermediate Stops (Demo Route Structure)</h2>
          <div className="space-y-3 pl-2">
            {route.stops.map((stop, idx) => (
              <div key={stop} className="flex items-center gap-3">
                <div
                  className={`w-3.5 h-3.5 rounded-full border-2 ${
                    idx === 0
                      ? 'bg-[#2563EB] border-[#2563EB]'
                      : idx === route.stops.length - 1
                      ? 'bg-[#16A34A] border-[#16A34A]'
                      : 'bg-white border-slate-400'
                  }`}
                />
                <span className="text-sm font-medium text-[#1E293B]">{stop}</span>
                {idx === 0 && <Badge variant="blue">Start</Badge>}
                {idx === route.stops.length - 1 && <Badge variant="green">End</Badge>}
              </div>
            ))}
          </div>
        </div>

        {/* Map Preview Placeholder */}
        <div className="bg-blue-50/60 border-2 border-dashed border-blue-200 rounded-xl p-5 flex items-center gap-3">
          <MapPin className="w-6 h-6 text-[#2563EB] shrink-0" />
          <div>
            <h3 className="font-semibold text-sm text-[#1E293B]">Route Polyline Map Placeholder</h3>
            <p className="text-xs text-slate-600">
              Live Leaflet route map & GPS visualization will be connected in Phase 3.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}