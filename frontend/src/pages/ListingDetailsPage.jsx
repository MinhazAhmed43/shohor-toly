import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Button from '../components/common/Button';
import ContactSellerButton from '../components/marketplace/ContactSellerButton';
import ReportListingModal from '../components/marketplace/ReportListingModal';
import { label, priceText } from '../components/marketplace/ListingCard';
import { useAuth } from '../context/AuthContext';
import { getListing } from '../services/marketplaceService';

export default function ListingDetailsPage() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth(); // refetch after the session is restored
  const [item, setItem] = useState(null);
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(0);
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let ignore = false;
    setItem(null);
    setError('');
    setPhoto(0);
    getListing(id)
      .then((r) => { if (!ignore) setItem(r.data); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [id, isAuthenticated]);

  if (error) return <p className="p-6 text-sm text-red-600">{error} <Link to="/marketplace" className="text-blue-700 underline">Back to Marketplace</Link></p>;
  if (!item) return <div className="m-6 h-64 rounded-2xl bg-slate-100 animate-pulse" aria-label="Loading" />;

  const facts = [
    ['Category', label(item.category)],
    ['Condition', item.condition && label(item.condition)],
    ['Wants in exchange', item.exchangeFor],
    ['Neighborhood', item.neighborhood?.name],
    ['Service area', item.serviceArea],
    ['Availability', ['rent', 'service'].includes(item.type) && (item.isAvailable ? 'Available' : 'Not available now')],
    ['Availability note', item.availabilityNote],
    ['Status', item.status !== 'active' && label(item.status)]
  ].filter(([, value]) => value);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid md:grid-cols-2 gap-6">
      <div className="space-y-2">
        {item.images[photo]
          ? <img src={item.images[photo]} alt={item.title} className="w-full aspect-[4/3] object-contain rounded-2xl bg-slate-100" />
          : <div className="aspect-[4/3] rounded-2xl bg-slate-100 flex items-center justify-center text-sm text-slate-500">No photo</div>}
        <div className="flex gap-2">
          {item.images.length > 1 && item.images.map((url, i) => (
            <button key={url} type="button" aria-label={`Photo ${i + 1}`} onClick={() => setPhoto(i)}>
              <img src={url} alt="" className={`w-14 h-14 object-cover rounded-lg border-2 ${i === photo ? 'border-[#2563EB]' : 'border-transparent'}`} />
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-2xl font-bold text-[#2563EB]">{priceText(item)}</p>
        <h1 className="text-xl font-bold text-slate-900 break-words">{item.title}</h1>
        <dl className="text-sm space-y-1">
          {facts.map(([name, value]) => (
            <div key={name} className="flex gap-2"><dt className="text-slate-500">{name}:</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <p className="text-sm text-slate-700 whitespace-pre-line break-words">{item.description}</p>
        <Link to={`/marketplace/sellers/${item.owner._id}`} className="flex items-center gap-2 text-sm font-semibold text-blue-700">
          {item.owner.profileImage && <img src={item.owner.profileImage} alt="" className="w-9 h-9 rounded-full object-cover" />}
          {item.owner.name}
        </Link>
        {item.isOwner
          ? <Link to={`/marketplace/edit/${item._id}`} className="text-sm font-semibold text-blue-700">Edit listing</Link>
          : (
            <div className="space-y-3">
              <ContactSellerButton item={item} />
              {isAuthenticated && <Button variant="ghost" size="sm" onClick={() => setReporting(true)}>Report listing</Button>}
            </div>
          )}
      </div>
      <ReportListingModal id={item._id} isOpen={reporting} onClose={() => setReporting(false)} />
    </div>
  );
}