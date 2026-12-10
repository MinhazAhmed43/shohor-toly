import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Tag,
  Copy,
  Calendar,
  MapPin,
  Heart,
  ArrowLeft,
  CheckCircle2,
  Store,
  Info,
  PackageCheck,
  Loader2,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchOfferByIdFromApi, fetchOffersFromApi } from '../services/offerService';
import { useApp } from '../context/AppContext';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';
import OfferCard from '../components/business/OfferCard';

export default function OfferDetailsPage() {
  const { id } = useParams();
  const { savedOffers, toggleSaveItem } = useApp();

  const [offer, setOffer] = useState(null);
  const [otherBusinessOffers, setOtherBusinessOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadOffer() {
      setLoading(true);
      setError(null);
      try {
        const fetched = await fetchOfferByIdFromApi(id);
        if (!active) return;
        setOffer(fetched);

        if (fetched.businessId) {
          const allRes = await fetchOffersFromApi({ businessId: fetched.businessId });
          if (active) {
            setOtherBusinessOffers(allRes.items.filter((o) => o.id !== fetched.id));
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Offer not found.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOffer();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-16 text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mx-auto" />
        <p className="text-sm text-slate-600">Loading offer details from database...</p>
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-[#1E293B]">Offer Unavailable</h2>
        <p className="text-sm text-slate-600">{error}</p>
        <Link to="/deals">
          <Button size="sm">Back to Deals & Offers</Button>
        </Link>
      </div>
    );
  }

  const isSaved = savedOffers.includes(offer.id);
  const hasPricing =
    typeof offer.discountedPrice === 'number' && typeof offer.originalPrice === 'number';

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      toast.success(`Coupon code "${offer.couponCode}" copied to clipboard!`);
    } catch {
      toast.error('Clipboard copy failed. Please copy the code manually.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Link
        to="/deals"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#2563EB]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Deals & Offers
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="relative h-64 sm:h-80 bg-slate-100">
          <img src={offer.image} alt={offer.title} className="w-full h-full object-cover" />
          <span className="absolute top-4 left-4 px-3.5 py-1.5 rounded-xl text-sm font-bold bg-[#F59E0B] text-white shadow">
            {offer.discountValue}
          </span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Badge variant="blue">{offer.offerType}</Badge>
              <Badge variant="gray">{offer.category}</Badge>
              <Badge variant="orange">Demo Offer</Badge>
              {offer.isExpiringSoon && <Badge variant="red">Expiring Soon</Badge>}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-[#1E293B]">{offer.title}</h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
              {offer.description}
            </p>
          </div>

          <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <Link
                to={`/businesses/${offer.businessSlug}`}
                className="font-bold text-sm sm:text-base text-[#1E293B] hover:text-[#2563EB] flex items-center gap-1.5"
              >
                <Store className="w-4 h-4 text-[#2563EB]" /> {offer.businessName}
              </Link>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" /> {offer.address}, {offer.area}
              </p>
            </div>

            <div className="flex gap-2">
              {offer.businessSlug && (
                <Link to={`/businesses/${offer.businessSlug}`}>
                  <Button size="sm" variant="outline">
                    Business Profile
                  </Button>
                </Link>
              )}
              {offer.businessId && (
                <Link to={`/explore?businessId=${offer.businessId}`}>
                  <Button size="sm" variant="ghost" className="border border-slate-200">
                    Map
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {hasPricing && (
            <div className="flex items-baseline gap-3 pb-4 border-b border-slate-200">
              <span className="text-3xl font-bold text-[#16A34A]">৳{offer.discountedPrice}</span>
              <span className="text-base text-slate-400 line-through">৳{offer.originalPrice}</span>
              <Badge variant="green">Save ৳{offer.originalPrice - offer.discountedPrice}</Badge>
            </div>
          )}

          <div className="bg-blue-50/70 border border-dashed border-blue-300 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-semibold text-slate-500 block">
                  In-Store Coupon Code (Show at counter — no online payment)
                </span>
                <span className="text-2xl font-mono font-bold text-[#2563EB] flex items-center gap-2 mt-1">
                  <Tag className="w-5 h-5" /> {offer.couponCode || 'NO CODE REQUIRED'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {offer.couponCode && (
                  <Button onClick={copyCode}>
                    <Copy className="w-4 h-4" /> Copy Coupon Code
                  </Button>
                )}
                <Button
                  variant="outline"
                  onClick={() => toggleSaveItem('offer', offer.id, offer.title)}
                >
                  <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
                  {isSaved ? 'Saved' : 'Save Offer'}
                </Button>
              </div>
            </div>

            <div className="text-xs text-blue-900 bg-white/80 rounded-xl p-3 border border-blue-100 flex items-start gap-2">
              <Info className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>
                <strong>How to redeem:</strong> Visit the physical merchant location in Narayanganj and present this coupon code before billing. (Demonstration prototype — no live redemption tracking).
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h3 className="font-semibold text-[#1E293B] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#2563EB]" /> Validity Period
              </h3>
              <p className="text-xs text-slate-600">
                <strong>Start Date:</strong> {offer.startDate}
              </p>
              <p className="text-xs text-slate-600">
                <strong>Expiry Date:</strong> {offer.expiryDate}
              </p>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h3 className="font-semibold text-[#1E293B] flex items-center gap-1.5">
                <PackageCheck className="w-4 h-4 text-[#16A34A]" /> Applicable Products / Services
              </h3>
              {offer.applicableProducts?.length > 0 ? (
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                  {offer.applicableProducts.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 italic">See terms below.</p>
              )}
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h3 className="font-semibold text-sm text-[#1E293B] mb-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A]" /> Terms & Conditions
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">{offer.termsAndConditions}</p>
          </div>
        </div>
      </div>

      {otherBusinessOffers.length > 0 && (
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[#1E293B] mb-4">
            More Offers from {offer.businessName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {otherBusinessOffers.map((item) => (
              <OfferCard key={item.id} offer={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}