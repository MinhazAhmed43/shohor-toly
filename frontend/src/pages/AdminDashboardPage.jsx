
import { useCallback, useEffect, useState } from 'react';
import {
  Users, Store, Tag, AlertTriangle, RefreshCw,
  CheckCircle, XCircle, Ban, RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../api/apiClient';
import { MOCK_REPORTS, MOCK_TRANSPORT } from '../utils/mockData';
import PageHeader from '../components/common/PageHeader';
import MerchantApplicationsReview from '../components/admin/MerchantApplicationsReview';

const statusClasses = {
  pending: 'bg-amber-100 text-amber-800',
  verified: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-slate-200 text-slate-700'
};

const offerStatusClasses = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800'
};

function formatDate(value) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Invalid date' : date.toLocaleString();
}

export default function AdminDashboardPage() {
  const [section, setSection] = useState('businesses');
  const [status, setStatus] = useState('pending');
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);

  const [offerStatus, setOfferStatus] = useState('pending');
  const [offers, setOffers] = useState([]);
  const [offersLoading, setOffersLoading] = useState(false);
  const [reviewingOfferId, setReviewingOfferId] = useState(null);

  const loadBusinesses = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/admin/businesses', {
        params: { status }
      });
      setBusinesses(response.data || []);
    } catch (error) {
      toast.error(error.message || 'Unable to load business submissions.');
    } finally {
      setLoading(false);
    }
  }, [status]);

  const loadOffers = useCallback(async () => {
    try {
      setOffersLoading(true);
      const response = await apiClient.get('/admin/offers', {
        params: { status: offerStatus }
      });
      setOffers(response.data || []);
    } catch (error) {
      toast.error(error.message || 'Unable to load offers.');
    } finally {
      setOffersLoading(false);
    }
  }, [offerStatus]);

  useEffect(() => {
    if (section === 'businesses') loadBusinesses();
  }, [section, loadBusinesses]);

  useEffect(() => {
    if (section === 'offers') loadOffers();
  }, [section, loadOffers]);

  const reviewBusiness = async (business, decision) => {
    let reason = '';

    if (decision === 'rejected' || decision === 'suspended') {
      reason = window.prompt(
        decision === 'rejected'
          ? 'Enter the reason for rejecting this business:'
          : 'Enter the reason for suspending this business:'
      );

      if (reason === null) return;

      if (!reason.trim()) {
        toast.error('A reason is required.');
        return;
      }
    }

    const labels = {
      verified: 'approve',
      rejected: 'reject',
      suspended: 'suspend',
      restore: 'restore'
    };

    if (!window.confirm(`Are you sure you want to ${labels[decision]} "${business.name}"?`)) {
      return;
    }

    try {
      setReviewingId(business._id);

      await apiClient.patch(`/admin/businesses/${business._id}/review`, {
        decision,
        reason
      });

      toast.success(`Business ${decision} successfully.`);
      await loadBusinesses();
    } catch (error) {
      toast.error(error.message || 'Business review failed.');
    } finally {
      setReviewingId(null);
    }
  };

  const reviewOffer = async (offer, decision) => {
    let reason = '';

    if (decision === 'rejected') {
      reason = window.prompt('Enter the reason for rejecting this offer:');

      if (reason === null) return;

      if (!reason.trim()) {
        toast.error('A rejection reason is required.');
        return;
      }
    }

    const action = decision === 'approved' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${action} "${offer.title}"?`)) {
      return;
    }

    try {
      setReviewingOfferId(offer._id);

      await apiClient.patch(`/admin/offers/${offer._id}/review`, {
        decision,
        ...(decision === 'rejected' ? { reason: reason.trim() } : {})
      });

      toast.success(`Offer ${decision} successfully.`);
      await loadOffers();
    } catch (error) {
      toast.error(error.message || 'Offer review failed.');
    } finally {
      setReviewingOfferId(null);
    }
  };

  const tabs = [
    { id: 'businesses', label: 'Business Verification' },
    { id: 'applications', label: 'Merchant Applications' },
    { id: 'offers', label: 'Offer Moderation' },
    { id: 'reports', label: 'Community Reports' },
    { id: 'transport', label: 'Transport Management' }
  ];

  return (
    <div>
      <PageHeader
        title="Platform Admin Control Panel"
        subtitle="Review merchant applications, business listings and offers."
        breadcrumb="Admin Dashboard"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Merchant Applications', value: 'Live review', icon: Users, color: 'text-blue-600' },
            { label: 'Business Submissions', value: 'Live review', icon: Store, color: 'text-green-600' },
            { label: 'Offer Moderation', value: 'Live review', icon: Tag, color: 'text-amber-600' },
            { label: 'Community Reports', value: String(MOCK_REPORTS.length), icon: AlertTriangle, color: 'text-red-600' }
          ].map((item) => (
            <div key={item.label} className="bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">{item.label}</span>
                <item.icon className={`w-4 h-4 ${item.color}`} />
              </div>
              <p className="text-lg font-bold mt-2">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold ${
                section === item.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {section === 'businesses' && (
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap gap-3 items-center">
              <div>
                <h2 className="font-bold text-lg">Business Verification Queue</h2>
                <p className="text-sm text-slate-500">
                  Review business listings submitted by merchants.
                </p>
              </div>

              <div className="ml-auto flex gap-2 items-center">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                  <option value="suspended">Suspended</option>
                  <option value="all">All merchant businesses</option>
                </select>

                <button
                  onClick={loadBusinesses}
                  className="p-2 border rounded-lg hover:bg-slate-50"
                  title="Refresh"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>

            {loading ? (
              <p className="p-8 text-center text-slate-500">Loading submissions...</p>
            ) : businesses.length === 0 ? (
              <div className="p-10 text-center text-slate-500">
                No businesses found for this status.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {businesses.map((business) => (
                  <article key={business._id} className="p-5 space-y-3">
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-base">{business.name}</h3>
                        <p className="text-sm text-slate-500">
                          {business.category} · {business.area}, {business.city}
                        </p>
                      </div>

                      <span className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${
                        statusClasses[business.verificationStatus] || 'bg-slate-100 text-slate-700'
                      }`}>
                        {business.verificationStatus}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700">{business.description}</p>

                    <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-600">
                      <p><strong>Address:</strong> {business.address}</p>
                      <p><strong>Phone:</strong> {business.phone || 'Not provided'}</p>
                      <p><strong>Merchant:</strong> {business.owner?.name || 'Unknown'}</p>
                      <p><strong>Email:</strong> {business.owner?.email || 'Not provided'}</p>
                    </div>

                    {business.rejectionReason && (
                      <p className="text-sm text-red-600">
                        Previous reason: {business.rejectionReason}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      {(business.verificationStatus === 'pending' ||
                        business.verificationStatus === 'rejected') && (
                        <button
                          disabled={reviewingId === business._id}
                          onClick={() => reviewBusiness(business, 'verified')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-green-600 text-white text-sm disabled:opacity-50"
                        >
                          <CheckCircle size={15} /> Approve
                        </button>
                      )}

                      {(business.verificationStatus === 'pending' ||
                        business.verificationStatus === 'verified') && (
                        <button
                          disabled={reviewingId === business._id}
                          onClick={() => reviewBusiness(business, 'rejected')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white text-sm disabled:opacity-50"
                        >
                          <XCircle size={15} /> Reject
                        </button>
                      )}

                      {business.verificationStatus === 'verified' && (
                        <button
                          disabled={reviewingId === business._id}
                          onClick={() => reviewBusiness(business, 'suspended')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-700 text-white text-sm disabled:opacity-50"
                        >
                          <Ban size={15} /> Suspend
                        </button>
                      )}

                      {business.verificationStatus === 'suspended' && (
                        <button
                          disabled={reviewingId === business._id}
                          onClick={() => reviewBusiness(business, 'restore')}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-600 text-white text-sm disabled:opacity-50"
                        >
                          <RotateCcw size={15} /> Restore
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {section === 'applications' && <MerchantApplicationsReview />}

        {section === 'offers' && (
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap items-center gap-3">
              <div>
                <h2 className="font-bold text-lg">Live Offer Moderation</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Review offers submitted by merchants before public display.
                </p>
              </div>

              <div className="ml-auto flex flex-wrap gap-2">
                <select
                  value={offerStatus}
                  onChange={(e) => setOfferStatus(e.target.value)}
                  className="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="pending">Pending Offers</option>
                  <option value="approved">Approved Offers</option>
                  <option value="rejected">Rejected Offers</option>
                  <option value="all">All Offers</option>
                </select>

                <button
                  onClick={loadOffers}
                  className="p-2 border rounded-lg hover:bg-slate-50"
                  title="Refresh offers"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
            </div>

            {offersLoading ? (
              <p className="p-8 text-center text-slate-500">Loading offers...</p>
            ) : offers.length === 0 ? (
              <div className="p-10 text-center text-slate-500">
                No offers found for this status.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {offers.map((offer) => {
                  const business = typeof offer.business === 'object'
                    ? offer.business
                    : null;

                  const approval = offer.approvalStatus || 'pending';

                  return (
                    <article key={offer._id} className="p-5 space-y-3">
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-base">{offer.title}</h3>
                          <p className="text-sm text-slate-500 mt-1">
                            {business?.name || 'Business'} · {business?.area || ''}
                          </p>
                        </div>

                        <span className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${
                          offerStatusClasses[approval] || offerStatusClasses.pending
                        }`}>
                          {approval}
                        </span>
                      </div>

                      <p className="text-sm text-slate-700">{offer.description}</p>

                      <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-600">
                        <p><strong>Offer type:</strong> {offer.offerType}</p>
                        <p><strong>Discount:</strong> {offer.discountValue || 'Not specified'}</p>
                        <p><strong>Coupon:</strong> {offer.couponCode || 'No coupon'}</p>
                        <p><strong>Merchant:</strong> {offer.createdBy?.name || 'Unknown'}</p>
                        <p><strong>Valid from:</strong> {formatDate(offer.validFrom)}</p>
                        <p><strong>Valid until:</strong> {formatDate(offer.validUntil)}</p>
                      </div>

                      <div className="text-sm text-slate-600">
                        <strong>Terms:</strong> {offer.termsAndConditions}
                      </div>

                      {offer.rejectionReason && (
                        <p className="p-3 rounded-lg bg-red-50 text-sm text-red-700">
                          <strong>Rejection reason:</strong> {offer.rejectionReason}
                        </p>
                      )}

                      {approval === 'pending' && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            disabled={reviewingOfferId === offer._id}
                            onClick={() => reviewOffer(offer, 'approved')}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-green-600 text-white text-sm disabled:opacity-50"
                          >
                            <CheckCircle size={15} /> Approve Offer
                          </button>

                          <button
                            disabled={reviewingOfferId === offer._id}
                            onClick={() => reviewOffer(offer, 'rejected')}
                            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white text-sm disabled:opacity-50"
                          >
                            <XCircle size={15} /> Reject Offer
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {section === 'reports' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold mb-3">Community Reports</h2>
            <p className="text-xs text-amber-700 mb-3">Existing demo data only.</p>
            {MOCK_REPORTS.map((report) => (
              <div key={report.id} className="py-3 border-b last:border-0 text-sm">
                <strong>{report.title}</strong>
                <p className="text-slate-500">{report.category} · {report.area} · {report.status}</p>
              </div>
            ))}
          </div>
        )}

        {section === 'transport' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h2 className="font-bold mb-3">Transport Management</h2>
            <p className="text-xs text-amber-700 mb-3">Existing demo data only.</p>
            {MOCK_TRANSPORT.map((route) => (
              <div key={route.id} className="py-3 border-b last:border-0 text-sm">
                <strong>{route.name}</strong>
                <p className="text-slate-500">
                  {route.type} · {route.from} → {route.to} · Sample fare ৳{route.fare}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
