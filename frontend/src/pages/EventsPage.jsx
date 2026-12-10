import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Bookmark, Clock } from 'lucide-react';
import { MOCK_EVENTS } from '../utils/mockData';
import { useApp } from '../context/AppContext';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';

export default function EventsPage() {
  const { savedEvents, toggleSaveItem } = useApp();
  const [category, setCategory] = useState('All');

  const categories = ['All', 'Fair', 'Sports', 'Cultural'];
  const filtered = MOCK_EVENTS.filter(
    (ev) => category === 'All' || ev.category === category
  );

  return (
    <div>
      <PageHeader
        title="Narayanganj City Events"
        subtitle="Discover upcoming fairs, sports tournaments, and cultural programs (Demo Listings)."
        breadcrumb="Events"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="flex flex-wrap gap-2 mb-6">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                category === cat ? 'bg-[#2563EB] text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ev) => {
            const isSaved = savedEvents.includes(ev.id);
            return (
              <div
                key={ev.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs flex flex-col"
              >
                <div className="relative h-44">
                  <img src={ev.image} alt={ev.title} className="w-full h-full object-cover" />
                  <button
                    onClick={() => toggleSaveItem('event', ev.id, ev.title)}
                    className={`absolute top-3 right-3 p-2 rounded-full bg-white/90 shadow-xs cursor-pointer ${
                      isSaved ? 'text-[#2563EB]' : 'text-slate-500'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <Badge variant="green">{ev.category}</Badge>
                    <Link
                      to={`/events/${ev.id}`}
                      className="block font-bold text-lg text-[#1E293B] hover:text-[#2563EB] mt-2"
                    >
                      {ev.title}
                    </Link>
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">{ev.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#2563EB]" /> {ev.date} • <Clock className="w-3.5 h-3.5" /> {ev.time}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> {ev.venue}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}