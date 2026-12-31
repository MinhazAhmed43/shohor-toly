import ImageUpload from '../components/common/ImageUpload';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Store, PlusCircle, RefreshCw, Pencil, Archive,
  CheckCircle, Clock, XCircle, AlertTriangle,
  Tag, Trash2, CalendarDays
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../api/apiClient';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

const initialForm = {
  name: '',
  description: '',
  category: '',
  subCategory: '',
  address: '',
  area: '',
  city: 'Narayanganj',
  phone: '',
  email: '',
  website: '',
  latitude: '',
  longitude: ''
};

const initialOfferForm = {
  business: '',
  title: '',
  description: '',
  offerType: 'percentage',
  discountValue: '',
  originalPrice: '',
  discountedPrice: '',
  couponCode: '',
  applicableProducts: '',
  termsAndConditions: '',
  validFrom: '',
  validUntil: '',
  image: ''
};

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500';

const offerTypes = [
  { value: 'percentage', label: 'Percentage Discount' },
  { value: 'flat', label: 'Flat Discount' },
  { value: 'buy_one_get_one', label: 'Buy 1 Get 1' },
  { value: 'combo', label: 'Combo Offer' },
  { value: 'festival', label: 'Festival Offer' },
  { value: 'limited_time', label: 'Limited-Time Offer' }
];

function statusInfo(status) {
  const map = {
    pending: { label: 'Pending Review', variant: 'orange', Icon: Clock },
    verified: { label: 'Verified', variant: 'green', Icon: CheckCircle },
    rejected: { label: 'Rejected', variant: 'red', Icon: XCircle },
    suspended: { label: 'Suspended', variant: 'red', Icon: AlertTriangle },
    demo: { label: 'Demo', variant: 'blue', Icon: Store }
  };
  return map[status] || map.pending;
}

function offerStatusInfo(status) {
  const map = {
    pending: { label: 'Pending Review', className: 'bg-amber-100 text-amber-800' },
    approved: { label: 'Approved', className: 'bg-green-100 text-green-800' },
    rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800' }
  };
  return map[status] || map.pending;
}

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatDate(value) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Invalid date'
    : date.toLocaleString();
}

function getBusinessId(offer) {
  return typeof offer.business === 'object'
    ? offer.business?._id
    : offer.business;
}

export default function MerchantDashboardPage() {
  const [businesses, setBusinesses] = useState([]);
  const [stats, setStats] = useState({});
  const [offers, setOffers] = useState([]);

  const [tab, setTab] = useState('businesses');
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);

  const [offerForm, setOfferForm] = useState(initialOfferForm);
  const [editingOfferId, setEditingOfferId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [offersLoading, setOffersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingOfferId, setDeletingOfferId] = useState(null);

  const eligibleBusinesses = useMemo(
    () => businesses.filter(
      (business) =>
        business.verificationStatus === 'verified' &&
        business.isActive !== false &&
        !business.archivedAt
    ),
    [businesses]
  );

  const loadOffers = useCallback(async () => {
    try {
      setOffersLoading(true);
      const response = await apiClient.get('/merchant/offers');
      setOffers(response.data || []);
    } catch (error) {
      toast.error(error.message || 'Unable to load your offers.');
    } finally {
      setOffersLoading(false);
    }
  }, []);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);

      const [businessRes, statsRes] = await Promise.all([
        apiClient.get('/merchant/businesses'),
        apiClient.get('/merchant/dashboard')
      ]);

      setBusinesses(businessRes.data || []);
      setStats(statsRes.data || {});
    } catch (error) {
      toast.error(error.message || 'Unable to load merchant dashboard.');
    } finally {
      setLoading(false);
    }

    await loadOffers();
  }, [loadOffers]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const updateField = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const resetForm = () => {
    setForm(initialForm);
    setEditingId(null);
  };

  const startEdit = (business) => {
    setEditingId(business._id);
    setForm({
      name: business.name || '',
      description: business.description || '',
      category: business.category || '',
      subCategory: business.subCategory || '',
      address: business.address || '',
      area: business.area || '',
      city: business.city || 'Narayanganj',
      phone: business.phone || '',
      email: business.email || '',
      website: business.website || '',
      latitude: business.location?.latitude ?? '',
      longitude: business.location?.longitude ?? ''
    });
    setTab('add');
  };

  const submitBusiness = async (e) => {
    e.preventDefault();

    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.category.trim() ||
      !form.address.trim() ||
      !form.area.trim()
    ) {
      toast.error('Please complete all required fields.');
      return;
    }

    const latitude = form.latitude === '' ? null : Number(form.latitude);
    const longitude = form.longitude === '' ? null : Number(form.longitude);

    if (
      (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      toast.error('Please enter valid latitude and longitude.');
      return;
    }

    if ((latitude === null) !== (longitude === null)) {
      toast.error('Enter both latitude and longitude, or leave both empty.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      subCategory: form.subCategory.trim() || undefined,
      address: form.address.trim(),
      area: form.area.trim(),
      city: form.city.trim() || 'Narayanganj',
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      website: form.website.trim() || undefined,
      location: { latitude, longitude }
    };

    try {
      setSaving(true);

      if (editingId) {
        await apiClient.put(`/merchant/businesses/${editingId}`, payload);
        toast.success('Business updated and sent for review.');
      } else {
        await apiClient.post('/merchant/businesses', payload);
        toast.success('Business submitted for admin approval.');
      }

      resetForm();
      setTab('businesses');
      await loadDashboard();
    } catch (error) {
      toast.error(error.message || 'Could not save business.');
    } finally {
      setSaving(false);
    }
  };

  const archiveBusiness = async (business) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${business.name}"?`
    );

    if (!confirmed) return;

    try {
      await apiClient.delete(`/merchant/businesses/${business._id}`);
      toast.success('Business archived.');
      await loadDashboard();
    } catch (error) {
      toast.error(error.message || 'Could not archive business.');
    }
  };

  const updateOfferField = (e) => {
    const { name, value } = e.target;
    setOfferForm((previous) => ({ ...previous, [name]: value }));
  };

  const resetOfferForm = () => {
    setOfferForm(initialOfferForm);
    setEditingOfferId(null);
  };

  const startEditOffer = (offer) => {
    setEditingOfferId(offer._id);
    setOfferForm({
      business: getBusinessId(offer) || '',
      title: offer.title || '',
      description: offer.description || '',
      offerType: offer.offerType || 'percentage',
      discountValue: offer.discountValue || '',
      originalPrice: offer.originalPrice ?? '',
      discountedPrice: offer.discountedPrice ?? '',
      couponCode: offer.couponCode || '',
      applicableProducts: Array.isArray(offer.applicableProducts)
        ? offer.applicableProducts.join(', ')
        : '',
      termsAndConditions: offer.termsAndConditions || '',
      validFrom: toLocalDateTime(offer.validFrom),
      validUntil: toLocalDateTime(offer.validUntil),
      image: offer.image || ''
    });
    setTab('offerForm');
  };

  const submitOffer = async (e) => {
    e.preventDefault();

    if (
      !offerForm.business ||
      !offerForm.title.trim() ||
      !offerForm.description.trim() ||
      !offerForm.termsAndConditions.trim() ||
      !offerForm.validFrom ||
      !offerForm.validUntil
    ) {
      toast.error('Please complete all required offer fields.');
      return;
    }

    const startDate = new Date(offerForm.validFrom);
    const endDate = new Date(offerForm.validUntil);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate <= startDate
    ) {
      toast.error('Expiry date must be after the start date.');
      return;
    }

    const payload = {
      business: offerForm.business,
      title: offerForm.title.trim(),
      description: offerForm.description.trim(),
      offerType: offerForm.offerType,
      discountValue: offerForm.discountValue.trim() || undefined,
      originalPrice: offerForm.originalPrice === ''
        ? undefined
        : Number(offerForm.originalPrice),
      discountedPrice: offerForm.discountedPrice === ''
        ? undefined
        : Number(offerForm.discountedPrice),
      couponCode: offerForm.couponCode.trim() || undefined,
      applicableProducts: offerForm.applicableProducts
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      termsAndConditions: offerForm.termsAndConditions.trim(),
      validFrom: startDate.toISOString(),
      validUntil: endDate.toISOString(),
      image: offerForm.image.trim() || undefined
    };

    if (
      (payload.originalPrice !== undefined &&
        (!Number.isFinite(payload.originalPrice) || payload.originalPrice < 0)) ||
      (payload.discountedPrice !== undefined &&
        (!Number.isFinite(payload.discountedPrice) || payload.discountedPrice < 0))
    ) {
      toast.error('Please enter valid non-negative prices.');
      return;
    }

    try {
      setSaving(true);

      if (editingOfferId) {
        await apiClient.put(`/merchant/offers/${editingOfferId}`, payload);
        toast.success('Offer updated and sent for admin review again.');
      } else {
        await apiClient.post('/merchant/offers', payload);
        toast.success('Offer submitted for admin approval.');
      }

      resetOfferForm();
      setTab('offers');
      await loadOffers();
    } catch (error) {
      toast.error(error.message || 'Could not save offer.');
    } finally {
      setSaving(false);
    }
  };

  const deleteOffer = async (offer) => {
    if (!window.confirm(`Delete the offer "${offer.title}"?`)) return;

    try {
      setDeletingOfferId(offer._id);
      await apiClient.delete(`/merchant/offers/${offer._id}`);
      toast.success('Offer deleted.');
      await loadOffers();
    } catch (error) {
      toast.error(error.message || 'Could not delete offer.');
    } finally {
      setDeletingOfferId(null);
    }
  };

  const tabs = [
    { id: 'businesses', label: 'My Businesses' },
    { id: 'add', label: '+ Add Business' },
    { id: 'offers', label: 'My Offers' },
    { id: 'offerForm', label: '+ Create Offer' }
  ];

  return (
    <div>
      <PageHeader
        title="Merchant Dashboard"
        subtitle="Manage your business listings, offers and admin reviews."
        breadcrumb="Merchant Dashboard"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Businesses', value: stats.totalBusinesses ?? 0, color: 'text-blue-600' },
            { label: 'Pending Review', value: stats.pendingBusinesses ?? 0, color: 'text-amber-600' },
            { label: 'Verified', value: stats.verifiedBusinesses ?? 0, color: 'text-green-600' },
            { label: 'Rejected', value: stats.rejectedBusinesses ?? 0, color: 'text-red-600' }
          ].map((item) => (
            <div key={item.label} className="bg-white p-4 rounded-xl border border-slate-200">
              <p className="text-xs text-slate-500">{item.label}</p>
              <p className={`text-2xl font-bold mt-2 ${item.color}`}>{item.value}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'add') resetForm();
                if (item.id === 'offerForm') {
                  resetOfferForm();
                  if (eligibleBusinesses.length === 1) {
                    setOfferForm((previous) => ({
                      ...previous,
                      business: eligibleBusinesses[0]._id
                    }));
                  }
                }
                setTab(item.id);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold ${
                tab === item.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            onClick={loadDashboard}
            className="ml-auto inline-flex items-center gap-2 px-3 py-2 text-sm border rounded-lg"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        {tab === 'businesses' && (
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="font-bold text-lg">My Business Listings</h2>
              <p className="text-sm text-slate-500 mt-1">
                Only verified and active businesses can publish offers.
              </p>
            </div>

            {loading ? (
              <p className="p-8 text-center text-slate-500">Loading businesses...</p>
            ) : businesses.length === 0 ? (
              <div className="p-10 text-center">
                <Store className="mx-auto text-slate-400 mb-3" size={36} />
                <h3 className="font-semibold">No businesses yet</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Add your first business to submit it for verification.
                </p>
                <Button type="button" onClick={() => setTab('add')} className="mt-4">
                  <PlusCircle size={16} /> Add Business
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500">
                    <tr>
                      <th className="p-4">Business</th>
                      <th className="p-4">Area</th>
                      <th className="p-4">Category</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {businesses.map((business) => {
                      const info = statusInfo(business.verificationStatus);
                      return (
                        <tr key={business._id}>
                          <td className="p-4 font-semibold">{business.name}</td>
                          <td className="p-4">{business.area}</td>
                          <td className="p-4">{business.category}</td>
                          <td className="p-4">
                            <Badge variant={info.variant}>{info.label}</Badge>
                            {business.rejectionReason && (
                              <p className="text-xs text-red-600 mt-1 max-w-xs">
                                Reason: {business.rejectionReason}
                              </p>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => startEdit(business)}
                                className="p-2 rounded-lg border hover:bg-slate-50"
                                title="Edit business"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                onClick={() => archiveBusiness(business)}
                                className="p-2 rounded-lg border text-red-600 hover:bg-red-50"
                                title="Archive business"
                              >
                                <Archive size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {tab === 'add' && (
          <form
            onSubmit={submitBusiness}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 max-w-3xl space-y-4"
          >
            <div>
              <h2 className="font-bold text-lg">
                {editingId ? 'Edit Business' : 'Add New Business'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Your submission will remain pending until an admin reviews it.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Business Name *</label>
              <input name="name" value={form.name} onChange={updateField} required maxLength={140} className={inputClass} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Category *</label>
                <input name="category" value={form.category} onChange={updateField} required placeholder="Food, Fashion, Pharmacy..." className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Subcategory</label>
                <input name="subCategory" value={form.subCategory} onChange={updateField} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Description *</label>
              <textarea name="description" value={form.description} onChange={updateField} required maxLength={3000} rows={4} className={inputClass} />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Full Address *</label>
              <input name="address" value={form.address} onChange={updateField} required className={inputClass} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Area *</label>
                <input name="area" value={form.area} onChange={updateField} required placeholder="Chashara, Fatullah..." className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">City</label>
                <input name="city" value={form.city} onChange={updateField} className={inputClass} />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input name="phone" value={form.phone} onChange={updateField} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email</label>
                <input type="email" name="email" value={form.email} onChange={updateField} className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Website</label>
              <input name="website" value={form.website} onChange={updateField} placeholder="https://..." className={inputClass} />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Latitude (optional)</label>
                <input type="number" step="any" name="latitude" value={form.latitude} onChange={updateField} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Longitude (optional)</label>
                <input type="number" step="any" name="longitude" value={form.longitude} onChange={updateField} className={inputClass} />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" disabled={saving}>
                <PlusCircle size={16} />
                {saving ? 'Saving...' : editingId ? 'Update & Resubmit' : 'Submit for Approval'}
              </Button>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setTab('businesses');
                }}
                className="px-4 py-2 rounded-lg border text-sm"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {tab === 'offers' && (
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-wrap justify-between gap-3 items-center">
              <div>
                <h2 className="font-bold text-lg">My Offers</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Track approval status and manage offers submitted by you.
                </p>
              </div>
              <Button
                type="button"
                onClick={() => {
                  resetOfferForm();
                  setTab('offerForm');
                }}
              >
                <PlusCircle size={16} /> Create Offer
              </Button>
            </div>

            {offersLoading ? (
              <p className="p-8 text-center text-slate-500">Loading your offers...</p>
            ) : offers.length === 0 ? (
              <div className="p-10 text-center">
                <Tag className="mx-auto text-slate-400 mb-3" size={36} />
                <h3 className="font-semibold">You haven't created any offers yet</h3>
                <p className="text-sm text-slate-500 mt-1">
                  Create an offer for one of your verified businesses.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {offers.map((offer) => {
                  const info = offerStatusInfo(offer.approvalStatus);
                  const businessName =
                    typeof offer.business === 'object'
                      ? offer.business?.name
                      : businesses.find((b) => b._id === offer.business)?.name;

                  return (
                    <article key={offer._id} className="p-5">
                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h3 className="font-bold">{offer.title}</h3>
                          <p className="text-sm text-slate-500 mt-1">
                            {businessName || 'Your business'} · {offer.discountValue || offer.offerType}
                          </p>
                        </div>
                        <span className={`h-fit px-3 py-1 rounded-full text-xs font-semibold ${info.className}`}>
                          {info.label}
                        </span>
                      </div>

                      <p className="text-sm text-slate-600 mt-3">{offer.description}</p>

                      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500 mt-3">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={14} /> Starts: {formatDate(offer.validFrom)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={14} /> Expires: {formatDate(offer.validUntil)}
                        </span>
                        {offer.couponCode && <span>Coupon: <strong>{offer.couponCode}</strong></span>}
                      </div>

                      {offer.rejectionReason && (
                        <p className="mt-3 p-3 rounded-lg bg-red-50 text-sm text-red-700">
                          <strong>Admin's rejection reason:</strong> {offer.rejectionReason}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2 mt-4">
                        <button
                          onClick={() => startEditOffer(offer)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm hover:bg-slate-50"
                        >
                          <Pencil size={14} /> Edit & Resubmit
                        </button>
                        <button
                          disabled={deletingOfferId === offer._id}
                          onClick={() => deleteOffer(offer)}
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-red-200 text-red-600 text-sm hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                          {deletingOfferId === offer._id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {tab === 'offerForm' && (
          <form
            onSubmit={submitOffer}
            className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 max-w-4xl space-y-4"
          >
            <div>
              <h2 className="font-bold text-lg">
                {editingOfferId ? 'Edit Offer' : 'Create New Offer'}
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Every new or edited offer must be reviewed by an admin before appearing publicly.
              </p>
            </div>

            {eligibleBusinesses.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                You need at least one verified and active business before creating an offer.
                <button
                  type="button"
                  onClick={() => setTab('businesses')}
                  className="block mt-2 font-semibold underline"
                >
                  View my businesses
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Business *</label>
                  <select
                    name="business"
                    value={offerForm.business}
                    onChange={updateOfferField}
                    required
                    className={inputClass}
                  >
                    <option value="">Select your verified business</option>
                    {eligibleBusinesses.map((business) => (
                      <option key={business._id} value={business._id}>
                        {business.name} — {business.area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Offer Title *</label>
                  <input
                    name="title"
                    value={offerForm.title}
                    onChange={updateOfferField}
                    required
                    maxLength={160}
                    className={inputClass}
                    placeholder="e.g. Winter Special Discount"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Description *</label>
                  <textarea
                    name="description"
                    value={offerForm.description}
                    onChange={updateOfferField}
                    required
                    maxLength={3000}
                    rows={4}
                    className={inputClass}
                    placeholder="Describe the offer..."
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Offer Type *</label>
                    <select
                      name="offerType"
                      value={offerForm.offerType}
                      onChange={updateOfferField}
                      required
                      className={inputClass}
                    >
                      {offerTypes.map((type) => (
                        <option key={type.value} value={type.value}>{type.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Discount Value</label>
                    <input
                      name="discountValue"
                      value={offerForm.discountValue}
                      onChange={updateOfferField}
                      maxLength={100}
                      className={inputClass}
                      placeholder="e.g. 20% OFF or ৳100 OFF"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Original Price (optional)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="originalPrice"
                      value={offerForm.originalPrice}
                      onChange={updateOfferField}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Discounted Price (optional)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      name="discountedPrice"
                      value={offerForm.discountedPrice}
                      onChange={updateOfferField}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Coupon Code (optional)</label>
                    <input
                      name="couponCode"
                      value={offerForm.couponCode}
                      onChange={updateOfferField}
                      maxLength={50}
                      className={inputClass}
                      placeholder="e.g. WINTER20"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Applicable Products</label>
                    <input
                      name="applicableProducts"
                      value={offerForm.applicableProducts}
                      onChange={updateOfferField}
                      className={inputClass}
                      placeholder="Comma-separated product names"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Valid From *</label>
                    <input
                      type="datetime-local"
                      name="validFrom"
                      value={offerForm.validFrom}
                      onChange={updateOfferField}
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Valid Until *</label>
                    <input
                      type="datetime-local"
                      name="validUntil"
                      value={offerForm.validUntil}
                      onChange={updateOfferField}
                      required
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Terms & Conditions *</label>
                  <textarea
                    name="termsAndConditions"
                    value={offerForm.termsAndConditions}
                    onChange={updateOfferField}
                    required
                    maxLength={2000}
                    rows={3}
                    className={inputClass}
                    placeholder="Explain the conditions for using this offer..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">Offer Image URL (optional)</label>
                  <input
                    type="url"
                    name="image"
                    value={offerForm.image}
                    onChange={updateOfferField}
                    className={inputClass}
                    placeholder="https://..."
                  />
                  <ImageUpload onUploaded={(url) => updateOfferField({ target: { name: 'image', value: url, type: 'text' } })} />
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Button type="submit" disabled={saving}>
                    <PlusCircle size={16} />
                    {saving
                      ? 'Saving...'
                      : editingOfferId
                        ? 'Update & Resubmit for Review'
                        : 'Submit Offer for Approval'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      resetOfferForm();
                      setTab('offers');
                    }}
                    className="px-4 py-2 rounded-lg border text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </form>
        )}
      </div>
    </div>
  );
}