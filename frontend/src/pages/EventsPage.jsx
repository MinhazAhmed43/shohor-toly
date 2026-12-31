// FILE: frontend/src/pages/EventsPage.jsx (REPLACE)
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DirectoryList from '../components/civic/DirectoryList';
import Badge from '../components/common/Badge';
import { EVENT_CATEGORIES, formatDateTime } from '../utils/civicLabels';

export default function EventsPage() {
  const { savedEvents, toggleSaveItem } = useApp();

  return (
    <DirectoryList
      resource="events" title="Narayanganj City Events" breadcrumb="Events"
      subtitle="Fairs, sports, cultural and community programs."
      categories={EVENT_CATEGORIES} whenFilter
      renderCard={(ev) => (
        <article key={ev._id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {ev.images?.[0] && <img src={ev.images[0]} alt="" className="w-full h-40 object-cover" />}
          <div className="p-4 space-y-2 text-sm text-slate-600">
            <div className="flex justify-between items-center">
              <Badge variant={ev.displayStatus === 'cancelled' ? 'red' : 'green'}>
                {ev.displayStatus === 'cancelled' ? 'Cancelled' : EVENT_CATEGORIES[ev.category] || ev.category}
              </Badge>
              <button aria-label="Save event" className="cursor-pointer text-[#2563EB]"
                onClick={() => toggleSaveItem('event', ev._id, ev.title)}>
                <Bookmark className={`w-4 h-4 ${savedEvents.includes(ev._id) ? 'fill-current' : ''}`} />
              </button>
            </div>
            <Link to={`/events/${ev._id}`} className="block font-bold text-lg text-[#1E293B] hover:text-[#2563EB]">
              {ev.title}
            </Link>
            <p>{formatDateTime(ev.startDate)}</p>
            <p>{ev.venue}</p>
          </div>
        </article>
      )}
    />
  );
}