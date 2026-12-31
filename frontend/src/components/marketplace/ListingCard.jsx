import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';

export const label = (value = '') =>
  value.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());

export function priceText(item) {
  if (item.type === 'exchange') return 'Exchange';
  if (item.price == null) return 'Price on request';
  const amount = `৳${item.price.toLocaleString('en-IN')}`;
  return item.type === 'rent' ? `${amount} / ${item.rentPeriod}` : amount;
}

export default function ListingCard({ item, showSeller = false }) {
  const image = item.images?.[0];
  return (
    <Link to={`/marketplace/listings/${item._id}`}
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md flex flex-col">
      <div className="aspect-[4/3] bg-slate-100 flex items-center justify-center">
        {image
          ? <img src={image} alt={item.title} loading="lazy" className="w-full h-full object-cover" />
          : <ImageOff className="w-8 h-8 text-slate-400" aria-label="No photo" />}
      </div>
      <div className="p-3 space-y-1">
        <p className="font-bold text-[#2563EB]">{priceText(item)}</p>
        <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">{item.title}</h3>
        <p className="text-xs text-slate-500">
          {label(item.category)}{item.condition && `, ${label(item.condition)}`}
        </p>
        <p className="text-xs text-slate-500">{item.neighborhood?.name}</p>
        {showSeller && item.owner?.name && <p className="text-xs text-slate-500">Seller: {item.owner.name}</p>}
        {['rent', 'service'].includes(item.type) && !item.isAvailable && (
          <p className="text-xs font-medium text-amber-600">Not available now</p>
        )}
      </div>
    </Link>
  );
}