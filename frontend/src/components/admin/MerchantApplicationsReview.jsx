import { useState, useEffect, useCallback } from 'react';
import {
  Store,
  CheckCircle2,
  XCircle,
  Clock,
  Phone,
  MapPin,
  User,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import apiClient from '../../api/apiClient';

export default function MerchantApplicationsReview() {
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const query = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await apiClient.get(`/admin/merchant-applications${query}`);
      setApplications(res.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load merchant applications.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleReview = async (id, decision, reason = '') => {
    try {
      setActionLoadingId(id);
      setError('');
      await apiClient.patch(`/admin/merchant-applications/${id}/review`, {
        decision,
        ...(decision === 'rejected' ? { rejectionReason: reason || 'Requirements not met' } : {})
      });
      setRejectingId(null);
      setRejectionReason('');
      await fetchApplications();
    } catch (err) {
      setError(err.message || `Failed to ${decision} application.`);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      {/* Header & Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-[#2563EB]" />
            <h2 className="text-lg font-bold text-slate-900">Merchant Verification Queue</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Review local business onboarding requests and grant Merchant privileges.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {['pending', 'approved', 'rejected', 'all'].map((tab) => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                statusFilter === tab
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
          <button
            onClick={fetchApplications}
            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Applications List */}
      <div className="mt-5">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading merchant applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="py-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-sm font-semibold text-slate-700">
              No {statusFilter !== 'all' ? statusFilter : ''} merchant applications found.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              New business verification requests from users will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div
                key={app._id}
                className="p-5 rounded-xl border border-slate-200 bg-slate-50/60 hover:bg-white transition space-y-3"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-base font-bold text-slate-900">{app.businessName}</h3>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#2563EB] border border-blue-200">
                        {app.businessCategory}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                          app.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : app.status === 'rejected'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {app.status === 'pending' && <Clock className="w-3 h-3" />}
                        {app.status === 'approved' && <CheckCircle2 className="w-3 h-3" />}
                        {app.status === 'rejected' && <XCircle className="w-3 h-3" />}
                        {app.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2.5 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {app.applicant?.name || 'Applicant'} ({app.applicant?.email || 'N/A'})
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{app.contactNumber}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{app.businessAddress}</span>
                      </div>
                    </div>

                    {app.supportingInformation && (
                      <p className="mt-2.5 text-xs text-slate-700 bg-white p-3 rounded-lg border border-slate-200">
                        <span className="font-semibold text-slate-900">Details: </span>
                        {app.supportingInformation}
                      </p>
                    )}

                    {app.status === 'rejected' && app.rejectionReason && (
                      <p className="mt-2 text-xs text-red-700 font-medium">
                        Rejection Reason: {app.rejectionReason}
                      </p>
                    )}
                  </div>

                  {/* Approve / Reject Controls (only for pending applications) */}
                  {app.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleReview(app._id, 'approved')}
                        disabled={actionLoadingId === app._id}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {actionLoadingId === app._id ? 'Processing...' : 'Approve'}
                      </button>

                      <button
                        onClick={() => {
                          setRejectingId(rejectingId === app._id ? null : app._id);
                          setRejectionReason('');
                        }}
                        disabled={actionLoadingId === app._id}
                        className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  )}
                </div>

                {/* Optional Rejection Reason Input */}
                {rejectingId === app._id && (
                  <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Enter reason for rejection (e.g. Incomplete address or phone verification failed)"
                      className="flex-1 px-3.5 py-2 text-xs border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button
                      onClick={() => handleReview(app._id, 'rejected', rejectionReason)}
                      disabled={actionLoadingId === app._id}
                      className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}