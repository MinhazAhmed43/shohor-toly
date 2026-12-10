import { Link } from 'react-router-dom';
import {
  MapPin,
  Star,
  Heart,
  CheckCircle2,
  Tag,
  Map as MapIcon,
  ShieldAlert,
  Clock
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import Badge from '../common/Badge';

export default function BusinessCard({ business, activeOfferCount = 0, viewMode = 'grid' }) {
  const { savedBusinesses, toggleSaveItem } = useApp();
  const isSaved = savedBusinesses.includes(business.id);

  // Backward compatibility if HomePage passes Phase 2 business object
  const imageSrc = business.coverImage || business.cover;
  const status = business.verificationStatus || 'Demo';

  const statusBadge = {
    Verified: (
      <Badge variant="green">
        <CheckCircle2 className="w-3 h-3" /> Verified
      </Badge>
    ),
    Pending: <Badge variant="orange">Pending Verification</Badge>,
    Demo: <Badge variant="gray">Demo Record</Badge>,
    Rejected: <Badge variant="red">Rejected</Badge>,
    Suspended: (
      <Badge variant="red">
        <ShieldAlert className="w-3 h-3" /> Suspended
      </Badge>
    )
  };

  return (
    <div
      className={`bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex ${
        viewMode === 'list' ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      {/* Image Section */}
      <div
        className={`relative bg-slate-100 shrink-0 ${
          viewMode === 'list' ? 'h-44 sm:h-auto sm:w-64' : 'h-44'
        }`}
      >
        <img
          src={imageSrc}
          alt={business.name}
          className="w-full h-full object-cover"
        />

        <button
          onClick={() => toggleSaveItem('business', business.id, business.name)}
          className={`absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-xs shadow-xs cursor-pointer transition ${
            isSaved ? 'text-red-500' : 'text-slate-500 hover:text-red-500'
          }`}
          aria-label="Save business"
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {activeOfferCount > 0 && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#F59E0B] text-white shadow-xs">
            <Tag className="w-3 h-3" /> {activeOfferCount} Active {activeOfferCount > 1 ? 'Offers' : 'Offer'}
          </span>
        )}

        <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
          <Badge variant="blue">{business.category}</Badge>
          {business.subcategory && <Badge variant="gray">{business.subcategory}</Badge>}
        </div>
      </div>

      {/* Content Section */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <Link
              to={`/businesses/${business.slug}`}
              className="font-bold text-base text-[#1E293B] hover:text-[#2563EB] line-clamp-1"
            >
              {business.name}
            </Link>
            {statusBadge[status] || statusBadge.Demo}
          </div>

          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span className="line-clamp-1">
              {business.area} • {business.address}
            </span>
          </p>

          <p className="text-xs text-slate-600 mt-2 line-clamp-2">{business.description}</p>

          {/* Rating (only when genuine rating exists) */}
          <div className="mt-3 flex items-center gap-3 text-xs">
            {business.rating ? (
              <span className="flex items-center gap-1 font-semibold text-amber-600">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {business.rating} ({business.reviewCount || 0})
              </span>
            ) : (
              <span className="text-slate-400 italic">No verified ratings yet</span>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {typeof business.latitude === 'number' && typeof business.longitude === 'number' ? (
            <Link
              to={`/explore?businessId=${business.id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#2563EB]"
            >
              <MapIcon className="w-3.5 h-3.5 text-[#2563EB]" /> View on Map
            </Link>
          ) : (
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" /> Coordinates unavailable
            </span>
          )}

          <Link
            to={`/businesses/${business.slug}`}
            className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-blue-700 transition"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}