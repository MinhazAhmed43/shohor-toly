import { Link } from 'react-router-dom';
import { Bus, Train, Ship, Clock, ArrowRight, Bookmark } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';

export default function TransportCard({ route }) {
  const { savedRoutes, toggleSaveItem } = useApp();
  const isSaved = savedRoutes.includes(route.id);

  const typeIcon = {
    Bus: <Bus className="w-4 h-4 text-[#2563EB]" />,
    Train: <Train className="w-4 h-4 text-[#16A34A]" />,
    Launch: <Ship className="w-4 h-4 text-[#F59E0B]" />
  };

  const statusVariant = {
    'LIVE GPS': 'green',
    'VERIFIED UPDATE': 'blue',
    'ESTIMATED': 'orange',
    'SCHEDULED': 'gray'
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:shadow-md transition-all">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center">
            {typeIcon[route.type]}
          </div>
          <div>
            <Link
              to={`/transport/${route.id}`}
              className="font-bold text-sm sm:text-base text-[#1E293B] hover:text-[#2563EB]"
            >
              {route.name}
            </Link>
            <p className="text-xs text-slate-500">{route.type} • {route.lastUpdated}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={statusVariant[route.status] || 'gray'}>{route.status}</Badge>
          <button
            onClick={() => toggleSaveItem('route', route.id, route.name)}
            className={`p-1.5 rounded-lg border border-slate-200 cursor-pointer ${
              isSaved ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-400 hover:text-slate-700'
            }`}
            aria-label="Save route"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="py-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
        <div>
          <span className="text-xs text-slate-400 block">From</span>
          <span className="font-semibold text-sm text-[#1E293B]">{route.from}</span>
          <span className="text-xs text-[#2563EB] font-medium block">{route.departure}</span>
        </div>

        <div className="flex flex-col items-start sm:items-center text-xs text-slate-500">
          <span className="flex items-center gap-1 font-medium">
            <Clock className="w-3.5 h-3.5" /> {route.duration}
          </span>
          <div className="flex items-center gap-1 text-slate-300 my-1">
            <span>••••</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>••••</span>
          </div>
          <span>{route.stops.length} stops</span>
        </div>

        <div className="sm:text-right">
          <span className="text-xs text-slate-400 block">To</span>
          <span className="font-semibold text-sm text-[#1E293B]">{route.to}</span>
          <span className="text-xs text-slate-600 font-medium block">Est. {route.arrival}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-500">Sample Fare: </span>
          <span className="text-base font-bold text-[#16A34A]">৳{route.fare}</span>
        </div>
        <Link
          to={`/transport/${route.id}`}
          className="text-xs font-semibold text-[#2563EB] hover:underline"
        >
          View Route & Stops →
        </Link>
      </div>
    </div>
  );
}