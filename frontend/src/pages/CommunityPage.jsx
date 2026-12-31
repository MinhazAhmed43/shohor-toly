// FILE: frontend/src/pages/CommunityPage.jsx (REPLACE)
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import DirectoryList from '../components/civic/DirectoryList';
import MyReports from '../components/civic/MyReports';
import ReportForm from '../components/civic/ReportForm';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import Modal from '../components/common/Modal';
import { REPORT_CATEGORIES, REPORT_STATUSES, formatDate } from '../utils/civicLabels';

export default function CommunityPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(null); // null = closed, {} = new report
  const [version, setVersion] = useState(0);
  const refresh = () => {
    setEditing(null);
    setVersion((v) => v + 1);
  };

  return (
    <>
      <DirectoryList
        key={version}
        resource="reports" title="Community Reports" breadcrumb="Community"
        subtitle="Local problems reported by residents. This is not an emergency service."
        categories={REPORT_CATEGORIES}
        action={<Button onClick={() => (user ? setEditing({}) : navigate('/login'))}>Report a problem</Button>}
        renderCard={(r) => (
          <Link key={r._id} to={`/community/${r._id}`} className="block bg-white rounded-xl border border-slate-200 overflow-hidden">
            {r.images?.[0] && <img src={r.images[0]} alt="" className="w-full h-40 object-cover" />}
            <div className="p-4 space-y-1 text-sm text-slate-600">
              <Badge variant={r.status === 'resolved' ? 'green' : 'orange'}>{REPORT_STATUSES[r.status]}</Badge>
              <h2 className="font-bold text-base text-[#1E293B]">{r.title}</h2>
              <p>{REPORT_CATEGORIES[r.category]}</p>
              <p>{r.area}, {formatDate(r.createdAt)}</p>
            </div>
          </Link>
        )}
      >
        {user && <MyReports version={version} onEdit={setEditing} onChanged={refresh} />}
      </DirectoryList>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={editing?._id ? 'Edit report' : 'Report a problem'}>
        {editing && <ReportForm report={editing._id ? editing : null} onSaved={refresh} />}
      </Modal>
    </>
  );
}