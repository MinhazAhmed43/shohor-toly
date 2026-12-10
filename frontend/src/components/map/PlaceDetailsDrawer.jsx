import { Link } from 'react-router-dom';
import {
  X,
  MapPin,
  Phone,
  Clock,
  Star,
  Navigation,
  Heart,
  ExternalLink,
  Database
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatDistance } from '../../utils/geoUtils';
import Badge from '../common/Badge';
import Button from '../common/Button';

export default function PlaceDetailsDrawer({ place, onClose, onGetDirections }) {
  const { savedBusinesses, toggleSaveItem } = useApp();
  if (!place) return null;

  const isSaved = savedBusinesses.includes(place.id);

  return (
    <div className="bg-white border border-slate-200 rounded-t-2xl lg:rounded-2xl shadow-xl p-5 space-y-4">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            <Badge variant="blue">{place.categoryLabel}</Badge>
            <Badge variant={place.source === 'OpenStreetMap' ? 'green' : 'orange'}>
              <Database className="w-3 h-3" /> {place.source}
            </Badge>
          </div>
          <h2 className="text-lg font-bold text-[#1E293B] leading-snug">{place.name}</h2>
        </div>

        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Close place details"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Distance & Verified Rating */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        {place.distanceKm !== null && place.distanceKm !== undefined && (
          <span className="px-2.5 py-1 rounded-md bg-green-50 text-[#16A34A] font-semibold">
            {formatDistance(place.distanceKm)} (straight-line)
          </span>
        )}
        {place.rating ? (
          <span className="flex items-center gap-1 font-semibold text-amber-600">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {place.rating} (Demo Rating)
          </span>
        ) : (
          <span className="text-slate-400">No verified rating available</span>
        )}
      </div>

      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{place.description}</p>

      {/* Metadata Fields with Graceful Fallbacks */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100 text-xs sm:text-sm">
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
          <span className="text-slate-700">{place.address}</span>
        </div>

        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span className="text-slate-700">
            {place.phone || <span className="text-slate-400 italic">Phone number not available</span>}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#F59E0B] shrink-0" />
          <span className="text-slate-700">
            {place.openingHours || <span className="text-slate-400 italic">Opening hours not listed</span>}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onGetDirections(place)} className="flex-1">
          <Navigation className="w-3.5 h-3.5" /> Get Directions
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={() => toggleSaveItem('business', place.id, place.name)}
        >
          <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-red-500 text-red-500' : ''}`} />
          {isSaved ? 'Saved' : 'Save'}
        </Button>

        {place.slug && (
          <Link to={`/businesses/${place.slug}`} className="w-full">
            <Button size="sm" variant="ghost" className="w-full border border-slate-200">
              <ExternalLink className="w-3.5 h-3.5" /> View Full Business Profile
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}