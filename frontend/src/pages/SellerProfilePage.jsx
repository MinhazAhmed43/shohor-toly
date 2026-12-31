import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ListingCard from '../components/marketplace/ListingCard';
import { getSeller } from '../services/marketplaceService';

export default function SellerProfilePage() {
  const { userId } = useParams();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setProfile(null);
    setError('');
    getSeller(userId)
      .then((r) => { if (!ignore) setProfile(r.data); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [userId]);

  if (error) return <p className="p-6 text-sm text-red-600">{error}</p>;
  if (!profile) return <div className="m-6 h-40 rounded-2xl bg-slate-100 animate-pulse" aria-label="Loading" />;

  const sections = [['Active listings', profile.listings], ['Services', profile.services], ['Sold', profile.history]];
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex items-center gap-3">
        {profile.seller.profileImage && <img src={profile.seller.profileImage} alt="" className="w-16 h-16 rounded-full object-cover" />}
        <h1 className="text-2xl font-bold text-[#1E293B]">{profile.seller.name}</h1>
      </div>
      {sections.filter(([, items]) => items.length).map(([title, items]) => (
        <section key={title} className="space-y-2">
          <h2 className="font-bold">{title}</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {items.map((item) => <ListingCard key={item._id} item={item} />)}
          </div>
        </section>
      ))}
    </div>
  );
}