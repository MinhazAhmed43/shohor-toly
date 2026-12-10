import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, User } from 'lucide-react';
import { MOCK_REPORTS } from '../utils/mockData';
import Badge from '../components/common/Badge';

export default function ReportDetailsPage() {
  const { id } = useParams();
  const report = MOCK_REPORTS.find((r) => r.id === id) || MOCK_REPORTS[0];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link
        to="/community"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-5"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Community Reports
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <img src={report.image} alt={report.title} className="w-full h-64 sm:h-80 object-cover" />
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <Badge variant="gray">{report.category}</Badge>
            <Badge variant={report.status === 'Resolved' ? 'green' : 'orange'}>
              {report.status}
            </Badge>
            <Badge variant="blue">Demo Report</Badge>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">{report.title}</h1>

          <div className="flex flex-wrap gap-4 text-xs text-slate-500 mt-3 pb-5 border-b border-slate-200">
            <span className="flex items-center gap-1">
              <MapPin className="w-4 h-4 text-[#2563EB]" /> {report.area}, Narayanganj
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-4 h-4" /> {report.date}
            </span>
            <span className="flex items-center gap-1">
              <User className="w-4 h-4" /> Reported by {report.author}
            </span>
          </div>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed mt-5">
            {report.description}
          </p>
        </div>
      </div>
    </div>
  );
}