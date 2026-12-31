// FILE: frontend/src/components/civic/MyReports.jsx (NEW)
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../common/Button';
import Badge from '../common/Badge';
import {
  listMyReports, withdrawReport, listReportNotifications, readReportNotification
} from '../../services/civicService';
import { REPORT_STATUSES, formatDate, errorText } from '../../utils/civicLabels';

export default function MyReports({ version, onEdit, onChanged }) {
  const [reports, setReports] = useState(null);
  const [notices, setNotices] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    listMyReports().then(setReports).catch((err) => setError(errorText(err)));
    listReportNotifications().then((list) => setNotices(list.filter((n) => !n.isRead))).catch(() => {});
  }, []);
  useEffect(load, [load, version]);

  const withdraw = async (id) => {
    if (!window.confirm('Withdraw this report?')) return;
    try {
      await withdrawReport(id);
      onChanged();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const dismiss = async (id) => {
    await readReportNotification(id).catch(() => {});
    setNotices((list) => list.filter((n) => n._id !== id));
  };

  return (
    <section className="bg-white rounded-xl border border-slate-200 p-4 mb-6 space-y-3 text-sm">
      <h2 className="font-bold text-[#1E293B]">My reports</h2>
      {notices.map((n) => (
        <div key={n._id} className="flex justify-between gap-3 bg-blue-50 rounded-lg p-3">
          <p><strong>{n.title}:</strong> {n.message}</p>
          <button className="text-[#2563EB] cursor-pointer" onClick={() => dismiss(n._id)}>Mark read</button>
        </div>
      ))}
      {error && <p className="text-red-600">{error}</p>}
      {!error && !reports && <p role="status">Loading...</p>}
      {reports?.length === 0 && <p className="text-slate-500">You have not submitted any report yet.</p>}
      {reports?.map((r) => (
        <div key={r._id} className="border-t border-slate-100 pt-3 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{r.title}</strong>
            <Badge variant={r.status === 'resolved' ? 'green' : r.status === 'rejected' ? 'red' : 'orange'}>
              {REPORT_STATUSES[r.status]}
            </Badge>
            <span className="text-slate-500">{formatDate(r.createdAt)}</span>
          </div>
          {r.adminResponse && <p className="text-slate-600">Admin response: {r.adminResponse}</p>}
          {r.status === 'pending' && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => onEdit(r)}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => withdraw(r._id)}>Withdraw</Button>
            </div>
          )}
        </div>
      ))}
    </section>
  );
}