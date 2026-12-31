// FILE: frontend/src/components/admin/civic/ReportsReview.jsx (NEW)
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../common/Button';
import PointMap from '../../map/PointMap';
import { adminList, adminUpdate } from '../../../services/civicService';
import { REPORT_CATEGORIES, REPORT_STATUSES, formatDate, errorText } from '../../../utils/civicLabels';

const inputClass = 'px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white';

function ReportRow({ report, onSaved }) {
  const [status, setStatus] = useState(report.status);
  const [adminResponse, setAdminResponse] = useState(report.adminResponse || '');

  const save = async () => {
    try {
      await adminUpdate('reports', report._id, { status, adminResponse });
      toast.success('Report updated.');
      onSaved();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <details className="border-t border-slate-100 py-3 text-sm">
      <summary className="cursor-pointer">
        <strong>{report.title}</strong> ({REPORT_STATUSES[report.status]})
      </summary>
      <div className="mt-2 space-y-2">
        <p className="whitespace-pre-line">{report.description}</p>
        <p className="text-slate-500">
          {REPORT_CATEGORIES[report.category]}, {report.area}, {formatDate(report.createdAt)}
          {report.reportedBy?.email ? `, by ${report.reportedBy.email}` : ''}
        </p>
        {report.images?.[0] && <img src={report.images[0]} alt="" className="max-h-56 rounded-lg" />}
        <PointMap location={report.location} />
        <select aria-label="Status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value)}>
          {Object.entries(REPORT_STATUSES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <textarea aria-label="Admin response" placeholder="Response to the reporter" rows={3} maxLength={2000}
          className={`${inputClass} w-full`} value={adminResponse} onChange={(e) => setAdminResponse(e.target.value)} />
        <Button size="sm" onClick={save}>Save review</Button>
      </div>
    </details>
  );
}

export default function ReportsReview() {
  const [filters, setFilters] = useState({ status: 'all', category: 'all', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    adminList('reports', filters).then(setResult).catch((err) => setError(errorText(err)));
  }, [filters]);
  useEffect(() => { load(); }, [load]);

  const select = (key, options, label) => (
    <select aria-label={label} className={inputClass} value={filters[key]}
      onChange={(e) => setFilters({ ...filters, page: 1, [key]: e.target.value })}>
      <option value="all">All {label}</option>
      {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5">
      <h2 className="font-bold mb-3">Community Reports</h2>
      <div className="flex flex-wrap gap-2 mb-3">
        {select('status', REPORT_STATUSES, 'statuses')}
        {select('category', REPORT_CATEGORIES, 'categories')}
      </div>
      {error && <p className="text-red-600 text-sm">{error}</p>}
      {!error && !result && <p className="text-sm">Loading...</p>}
      {result?.data.length === 0 && <p className="text-sm text-slate-500">No reports found.</p>}
      {result?.data.map((r) => <ReportRow key={r._id} report={r} onSaved={load} />)}
      {result?.pagination.pages > 1 && (
        <div className="flex gap-3 items-center mt-3 text-sm">
          <Button size="sm" variant="outline" disabled={filters.page <= 1}
            onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
          <span>Page {filters.page} of {result.pagination.pages}</span>
          <Button size="sm" variant="outline" disabled={filters.page >= result.pagination.pages}
            onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button>
        </div>
      )}
    </section>
  );
}