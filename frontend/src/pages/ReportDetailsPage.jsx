// FILE: frontend/src/pages/ReportDetailsPage.jsx (REPLACE)
import DetailsPage from '../components/civic/DetailsPage';
import { REPORT_CATEGORIES, REPORT_STATUSES, formatDate } from '../utils/civicLabels';

export default function ReportDetailsPage() {
  return (
    <DetailsPage
      resource="reports" backTo="/community" breadcrumb="Community"
      rows={(r) => [
        ['Status', REPORT_STATUSES[r.status]],
        ['Category', REPORT_CATEGORIES[r.category]],
        ['Area', r.area],
        ['Submitted', formatDate(r.createdAt)]
      ]}
    />
  );
}