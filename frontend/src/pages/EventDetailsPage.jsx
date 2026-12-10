import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, MapPin, Bookmark } from 'lucide-react';
import { MOCK_EVENTS } from '../utils/mockData';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { savedEvents, toggleSaveItem } = useApp();
  const event = MOCK_EVENTS.find((e) => e.id === id) || MOCK_EVENTS[0];
  const isSaved = savedEvents.includes(event.id);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Events
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <img src={event.image} alt={event.title} className="w-full h-64 sm:h-80 object-cover" />
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex gap-2">
              <Badge variant="green">{event.category}</Badge>
              <Badge variant="gray">Demo Event</Badge>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toggleSaveItem('event', event.id, event.title)}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#2563EB] text-[#2563EB]' : ''}`} />
              {isSaved ? 'Interested / Saved' : 'Save Event'}
            </Button>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">{event.title}</h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 my-5 text-sm">
            <p className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#2563EB]" /> <strong>Date:</strong> {event.date}
            </p>
            <p className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#2563EB]" /> <strong>Time:</strong> {event.time}
            </p>
            <p className="flex items-center gap-2 sm:col-span-2">
              <MapPin className="w-4 h-4 text-[#F59E0B]" /> <strong>Venue:</strong> {event.venue}
            </p>
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">{event.description}</p>
        </div>
      </div>
    </div>
  );
}