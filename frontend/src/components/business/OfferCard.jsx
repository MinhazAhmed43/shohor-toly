
import { Link } from 'react-router-dom';
import { Tag, Heart, Calendar, Copy, Store } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';

export default function OfferCard({ offer }) {
  const { savedOffers, toggleSaveItem } = useApp();
  const isSaved = savedOffers.includes(offer.id);

  // Support both Phase 2 and Phase 4 field names
  const badgeText = offer.discountValue || offer.discountBadge;
  const expiryText = offer.expiryDate || offer.validUntil;

  const hasPricing =
    typeof offer.discountedPrice === 'number' &&
    typeof offer.originalPrice === 'number';

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      toast.success(`Coupon "${offer.couponCode}" copied!`);
    } catch {
      toast.error('Unable to copy coupon code automatically.');
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col">

      {/* Image Section */}
      <div className="relative h-40 bg-slate-100">
        <img
          src={offer.image}
          alt={offer.title}
          className="w-full h-full object-cover"
        />

        {/* Discount Badge */}
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#F59E0B] text-white shadow-xs">
          {badgeText}
        </span>

        {/* Demo Offer Badge */}
        {offer.isDemo && (
          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900/80 text-white shadow">
            DEMO OFFER
          </span>
        )}

        {/* Save Offer Button */}
        <button
          onClick={() => toggleSaveItem('offer', offer.id, offer.title)}
          className={`absolute top-3 right-3 p-2 rounded-full bg-white/90 shadow-xs cursor-pointer ${
            isSaved ? 'text-red-500' : 'text-slate-500 hover:text-red-500'
          }`}
          aria-label="Save offer"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Offer Type */}
        {offer.offerType && (
          <div className="absolute bottom-2.5 left-3">
            <Badge variant="blue">{offer.offerType}</Badge>
          </div>
        )}
      </div>

      {/* Offer Details */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs font-medium text-[#2563EB] flex items-center gap-1 truncate">
              <Store className="w-3 h-3 shrink-0" />
              {offer.businessName}
            </span>

            {offer.isExpiringSoon && (
              <Badge variant="red">Expiring Soon</Badge>
            )}
          </div>

          {/* Offer Title */}
          <Link
            to={`/deals/${offer.id}`}
            className="font-bold text-base text-[#1E293B] hover:text-[#2563EB] line-clamp-2"
          >
            {offer.title}
          </Link>

          {/* Price Display */}
          <div className="flex items-baseline justify-between gap-2 mt-2.5">
            {hasPricing ? (
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-bold text-[#16A34A]">
                  ৳{offer.discountedPrice}
                </span>

                <span className="text-xs text-slate-400 line-through">
                  ৳{offer.originalPrice}
                </span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-[#16A34A]">
                {offer.offerType || 'Special In-Store Offer'}
              </span>
            )}

            <span className="text-[11px] text-slate-500">
              {offer.area}
            </span>
          </div>
        </div>

        {/* Coupon and Expiry Section */}
        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {offer.couponCode ? (
              <button
                onClick={copyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-50 text-[#2563EB] border border-dashed border-blue-300 text-xs font-mono font-semibold hover:bg-blue-100 cursor-pointer"
                title="Click to copy coupon code"
              >
                <Tag className="w-3 h-3" />
                {offer.couponCode}
                <Copy className="w-3 h-3" />
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                No code needed
              </span>
            )}

            <span className="text-[11px] text-slate-500 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {expiryText}
            </span>
          </div>

          {/* View Offer Button */}
          <Link
            to={`/deals/${offer.id}`}
            className="block w-full text-center py-1.5 rounded-lg bg-slate-100 hover:bg-[#2563EB] text-[#1E293B] hover:text-white text-xs font-semibold transition"
          >
            View Offer
          </Link>
        </div>
      </div>
    </div>
  );
}
