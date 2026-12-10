import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Mail,
  Globe,
  Clock,
  CheckCircle2,
  Heart,
  ArrowLeft,
  Share2,
  Navigation,
  Tag,
  Image as ImageIcon,
  MessageSquarePlus,
  ShieldAlert,
  Loader2,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../api/apiClient';
import {
  fetchBusinessBySlugFromApi,
  fetchBusinessesFromApi
} from '../services/businessService';
import { normalizeApiOffer } from '../services/offerService';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import OfferCard from '../components/business/OfferCard';
import BusinessCard from '../components/business/BusinessCard';

export default function BusinessDetailsPage() {
  const { slug } = useParams();
  const { savedBusinesses, toggleSaveItem } = useApp();

  const [business, setBusiness] = useState(null);
  const [businessOffers, setBusinessOffers] = useState([]);
  const [similarBusinesses, setSimilarBusinesses] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activePhoto, setActivePhoto] = useState('');

  const [revRating, setRevRating] = useState(5);
  const [revText, setRevText] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      setError(null);
      try {
        const biz = await fetchBusinessBySlugFromApi(slug);
        if (!active) return;
        setBusiness(biz);
        setActivePhoto(biz.gallery?.[0] || biz.coverImage);

        const [offersRes, reviewsRes, allBizRes] = await Promise.all([
          apiClient.get(`/offers/business/${biz.id}`),
          apiClient.get(`/reviews/business/${biz.id}`),
          fetchBusinessesFromApi({ category: biz.category, limit: 4 })
        ]);

        if (!active) return;
        setBusinessOffers((offersRes.data || []).map(normalizeApiOffer));
        setReviews(reviewsRes.data || []);
        setSimilarBusinesses(allBizRes.items.filter((b) => b.id !== biz.id).slice(0, 3));
      } catch (err) {
        if (active) setError(err.message || 'Business not found.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDetails();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />
        <p className="text-sm text-slate-600">Loading business profile from database...</p>
      </div>
    );
  }

  if (error || !business) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-[#1E293B]">Business Profile Unavailable</h2>
        <p className="text-sm text-slate-600">{error}</p>
        <Link to="/businesses">
          <Button size="sm">Back to Business Directory</Button>
        </Link>
      </div>
    );
  }

  const isSaved = savedBusinesses.includes(business.id);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Business profile link copied to clipboard!');
    } catch {
      toast.error('Could not copy link automatically.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!revText.trim()) {
      return toast.error('Please write a review comment.');
    }
    setSubmittingRev(true);
    try {
      const res = await apiClient.post('/reviews', {
        business: business.id,
        reviewerName: 'Monayem Islam (Demo)',
        rating: Number(revRating),
        comment: revText.trim()
      });
      setReviews([res.data, ...reviews]);
      setRevText('');
      toast.success('Demo review saved to MongoDB!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingRev(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
      <Link
        to="/businesses"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB] mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Business Directory
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="h-52 sm:h-72 bg-slate-200 relative">
          <img
            src={business.coverImage}
            alt={business.name}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-14 sm:-mt-16 mb-4">
            <img
              src={business.logo}
              alt={`${business.name} logo`}
              className="w-24 h-24 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
            />

            <div className="flex flex-wrap gap-2">
              {business.phone ? (
                <a href={`tel:${business.phone}`}>
                  <Button size="sm" variant="success">
                    <Phone className="w-4 h-4" /> Call Business
                  </Button>
                </a>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toast('Phone number is unavailable for this demo record.')}
                >
                  <Phone className="w-4 h-4 text-slate-400" /> Phone Unavailable
                </Button>
              )}

              {typeof business.latitude === 'number' && (
                <Link to={`/explore?businessId=${business.id}`}>
                  <Button size="sm">
                    <Navigation className="w-4 h-4" /> Open Directions
                  </Button>
                </Link>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleSaveItem('business', business.id, business.name)}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
                {isSaved ? 'Saved' : 'Save'}
              </Button>

              <Button size="sm" variant="ghost" onClick={handleShare}>
                <Share2 className="w-4 h-4" /> Share
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <Badge variant="blue">{business.category}</Badge>
            {business.subcategory && <Badge variant="gray">{business.subcategory}</Badge>}
            <Badge variant="gray">
              {business.area}, {business.city}
            </Badge>
            {business.verificationStatus === 'Verified' ? (
              <Badge variant="green">
                <CheckCircle2 className="w-3 h-3" /> Verified Merchant
              </Badge>
            ) : (
              <Badge variant="orange">
                <ShieldAlert className="w-3 h-3" /> Status: {business.verificationStatus}
              </Badge>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">{business.name}</h1>
          <p className="text-sm text-slate-600 mt-2 max-w-3xl leading-relaxed">
            {business.description}
          </p>

          {business.amenities?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-4">
              {business.amenities.map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                >
                  ✓ {item}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" />
              <div>
                <span className="text-xs text-slate-400 block">Address</span>
                <span className="font-medium text-[#1E293B]">
                  {business.address}, {business.area}, {business.city}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Phone className="w-4 h-4 text-[#16A34A] shrink-0 mt-1" />
              <div>
                <span className="text-xs text-slate-400 block">Phone Contact</span>
                <span className="font-medium text-slate-700">
                  {business.phone || <span className="text-slate-400 italic">Not provided</span>}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#F59E0B] shrink-0 mt-1" />
              <div>
                <span className="text-xs text-slate-400 block">Email / Website</span>
                <span className="font-medium text-slate-700 block truncate">
                  {business.email || <span className="text-slate-400 italic">Email not listed</span>}
                </span>
                {business.website && (
                  <span className="text-xs text-[#2563EB] flex items-center gap-1">
                    <Globe className="w-3 h-3" /> {business.website}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Active Offers */}
          <div id="offers" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
              <Tag className="w-5 h-5 text-[#F59E0B]" /> Active Deals & Offers ({businessOffers.length})
            </h2>

            {businessOffers.length === 0 ? (
              <p className="text-sm text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
                No active promotional offers listed for this business right now.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {businessOffers.map((offer) => (
                  <OfferCard key={offer.id} offer={offer} />
                ))}
              </div>
            )}
          </div>

          {/* Photo Gallery */}
          {business.gallery?.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
              <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                <ImageIcon className="w-5 h-5 text-[#2563EB]" /> Photo Gallery
              </h2>
              <div className="h-60 sm:h-72 rounded-xl overflow-hidden bg-slate-100 mb-3">
                <img src={activePhoto} alt="Gallery" className="w-full h-full object-cover" />
              </div>
            </div>
          )}

          {/* Reviews (Connected to POST /api/reviews) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold">Customer Reviews ({reviews.length})</h2>
                <p className="text-xs text-slate-500">
                  Demo reviews persisted in MongoDB (Full user authentication coming in Phase 6).
                </p>
              </div>
              <Badge variant="gray">
                {business.rating ? `★ ${business.rating}` : 'No Verified Rating'}
              </Badge>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="bg-slate-50 p-4 rounded-xl border border-slate-200 mb-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E293B] flex items-center gap-1.5">
                  <MessageSquarePlus className="w-4 h-4 text-[#2563EB]" /> Submit Demo Review
                </span>
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(e.target.value)}
                  className="text-xs px-2.5 py-1 rounded-lg border border-slate-300 bg-white"
                >
                  <option value={5}>★★★★★ (5/5)</option>
                  <option value={4}>★★★★☆ (4/5)</option>
                  <option value={3}>★★★☆☆ (3/5)</option>
                  <option value={2}>★★☆☆☆ (2/5)</option>
                  <option value={1}>★☆☆☆☆ (1/5)</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={revText}
                onChange={(e) => setRevText(e.target.value)}
                placeholder="Write a sample review to test MongoDB persistence..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              />

              <Button type="submit" size="sm" disabled={submittingRev}>
                {submittingRev ? 'Saving...' : 'Save Demo Review'}
              </Button>
            </form>

            {reviews.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No reviews submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev._id} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-[#1E293B]">
                        {rev.reviewerName || 'Demo Citizen'}
                      </span>
                      <Badge variant="gray">{rev.status}</Badge>
                    </div>
                    <div className="text-xs text-amber-500 my-1">
                      {'★'.repeat(rev.rating)}
                      {'☆'.repeat(5 - rev.rating)}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Opening Hours + Map Location */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="font-bold text-base flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-[#2563EB]" /> Opening Hours
            </h3>

            {Array.isArray(business.openingHours) && business.openingHours.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs sm:text-sm">
                {business.openingHours.map((slot, i) => (
                  <li key={i} className="py-2 flex items-center justify-between">
                    <span className="font-medium text-slate-700">{slot.day}</span>
                    {slot.isClosed ? (
                      <Badge variant="red">Closed</Badge>
                    ) : (
                      <span className="text-slate-600">
                        {slot.open} – {slot.close}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic bg-slate-50 p-3 rounded-xl border border-slate-100">
                Opening hours have not been provided for this business yet.
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2563EB]" /> Map Location
            </h3>
            <p className="text-xs text-slate-600">
              {business.address}, {business.area}, {business.city}
            </p>
            {typeof business.latitude === 'number' && typeof business.longitude === 'number' ? (
              <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-mono text-slate-600">
                  Coords: {business.latitude.toFixed(4)}, {business.longitude.toFixed(4)}
                </p>
                <Link to={`/explore?businessId=${business.id}`} className="block">
                  <Button size="sm" className="w-full">
                    <Navigation className="w-4 h-4" /> View & Get Directions on Map
                  </Button>
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Map coordinates unavailable.</p>
            )}
          </div>
        </div>
      </div>

      {similarBusinesses.length > 0 && (
        <div className="mt-10">
          <h2 className="text-xl font-bold text-[#1E293B] mb-4">Similar Businesses Nearby</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {similarBusinesses.map((sim) => (
              <BusinessCard key={sim.id} business={sim} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}