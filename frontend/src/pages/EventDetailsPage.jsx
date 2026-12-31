// FILE: frontend/src/pages/EventDetailsPage.jsx (REPLACE)
import DetailsPage from '../components/civic/DetailsPage';
import { EVENT_CATEGORIES, formatDateTime } from '../utils/civicLabels';

export default function EventDetailsPage() {
  return (
    <DetailsPage
      resource="events" backTo="/events" breadcrumb="Events"
      rows={(ev) => [
        ['Status', ev.displayStatus === 'cancelled' ? 'This event is cancelled' : ev.displayStatus],
        ['Category', EVENT_CATEGORIES[ev.category] || ev.category],
        ['Starts', formatDateTime(ev.startDate)],
        ['Ends', formatDateTime(ev.endDate)],
        ['Venue', ev.venue],
        ['Area', ev.area],
        ['Organizer', ev.organizer],
        ['Contact', ev.contactInfo]
      ]}
    />
  );
}