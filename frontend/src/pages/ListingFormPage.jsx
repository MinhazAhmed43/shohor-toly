import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import ImageUpload from '../components/common/ImageUpload';
import { label } from '../components/marketplace/ListingCard';
import { createListing, getListing, getOptions, updateListing } from '../services/marketplaceService';
import { myNeighborhoods } from '../services/neighborhoodService';

const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white disabled:bg-slate-100';
const EMPTY = {
  type: 'sell', neighborhood: '', title: '', description: '', category: '', price: '', condition: 'used',
  rentPeriod: 'day', isAvailable: true, availabilityNote: '', exchangeFor: '', serviceArea: '', images: []
};
const TYPE_NAMES = { sell: 'Sell a product', rent: 'Rent out', exchange: 'Exchange', service: 'Offer a service' };

export default function ListingFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    neighborhood: new URLSearchParams(window.location.search).get('neighborhood') || ''
  }));
  const [options, setOptions] = useState(null);
  const [hoods, setHoods] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let ignore = false;
    setForm(EMPTY);
    Promise.all([getOptions(), myNeighborhoods(), id ? getListing(id) : null])
      .then(([opts, mine, listing]) => {
        if (ignore) return;
        setHoods(mine.data.filter((m) => m.status === 'approved' && m.neighborhood?.status === 'active').map((m) => m.neighborhood));
        if (listing) {
          const d = listing.data;
          if (!d.isOwner) return setError('You can only edit your own listing.');
          const saved = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, d[k] ?? EMPTY[k]]));
          setForm({ ...saved, neighborhood: d.neighborhood._id });
        }
        setOptions(opts.data);
      })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [id]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const isService = form.type === 'service';

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const body = {
      ...form,
      price: form.price === '' || form.type === 'exchange' ? null : Number(form.price),
      condition: isService ? null : form.condition,
      rentPeriod: form.type === 'rent' ? form.rentPeriod : null
    };
    try {
      const { data } = id ? await updateListing(id, body) : await createListing(body);
      toast.success(id ? 'Changes saved' : 'Listing published');
      navigate(`/marketplace/listings/${data._id}`);
    } catch (err) {
      toast.error(err.errors?.[0]?.message || err.message);
      setBusy(false);
    }
  };

  if (error) return <p className="p-6 text-sm text-red-600">{error}</p>;
  if (!options) return <div className="m-6 h-64 rounded-2xl bg-slate-100 animate-pulse" aria-label="Loading" />;
  if (!id && !hoods.length) return <p className="p-6 text-sm">Join a neighborhood and get approved before posting a listing.</p>;

  return (
    <form onSubmit={submit} className="max-w-xl mx-auto px-4 py-6 space-y-3">
      <h1 className="text-2xl font-bold text-[#1E293B]">{id ? 'Edit listing' : 'Create listing'}</h1>
      <select aria-label="Listing type" className={input} disabled={Boolean(id)} value={form.type}
        onChange={(e) => setForm({ ...form, type: e.target.value, category: '' })}>
        {options.types.map((t) => <option key={t} value={t}>{TYPE_NAMES[t]}</option>)}
      </select>
      <select aria-label="Neighborhood" className={input} disabled={Boolean(id)} required value={form.neighborhood} onChange={set('neighborhood')}>
        <option value="">Choose neighborhood</option>
        {hoods.map((n) => <option key={n._id} value={n._id}>{n.name}</option>)}
      </select>
      <input aria-label="Title" placeholder="Title" required minLength="3" maxLength="150" className={input} value={form.title} onChange={set('title')} />
      <textarea aria-label="Description" placeholder="Description" required rows="5" maxLength="2000" className={input} value={form.description} onChange={set('description')} />
      <select aria-label="Category" className={input} required value={form.category} onChange={set('category')}>
        <option value="">Choose category</option>
        {(isService ? options.serviceCategories : options.productCategories).map((c) => <option key={c} value={c}>{label(c)}</option>)}
      </select>
      {form.type !== 'exchange' && (
        <input type="number" min="0" aria-label="Price" placeholder={isService ? 'Price in ৳ (optional)' : 'Price in ৳'}
          required={!isService} className={input} value={form.price} onChange={set('price')} />
      )}
      {!isService && (
        <select aria-label="Condition" className={input} value={form.condition} onChange={set('condition')}>
          {options.conditions.map((c) => <option key={c} value={c}>{label(c)}</option>)}
        </select>
      )}
      {form.type === 'rent' && (
        <select aria-label="Rent period" className={input} value={form.rentPeriod} onChange={set('rentPeriod')}>
          {options.rentPeriods.map((p) => <option key={p} value={p}>Per {p}</option>)}
        </select>
      )}
      {form.type === 'exchange' && (
        <input aria-label="Wanted in exchange" placeholder="What do you want in exchange?" required maxLength="300" className={input} value={form.exchangeFor} onChange={set('exchangeFor')} />
      )}
      {isService && (
        <input aria-label="Service area" placeholder="Service area" maxLength="150" className={input} value={form.serviceArea} onChange={set('serviceArea')} />
      )}
      {['rent', 'service'].includes(form.type) && (
        <>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })} /> Available now
          </label>
          <input aria-label="Availability note" placeholder="Availability, e.g. Friday and Saturday" maxLength="200" className={input} value={form.availabilityNote} onChange={set('availabilityNote')} />
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {form.images.map((url) => (
          <div key={url} className="text-center">
            <img src={url} alt="" className="w-20 h-20 object-cover rounded-lg" />
            <button type="button" className="text-xs text-red-600" onClick={() => setForm({ ...form, images: form.images.filter((u) => u !== url) })}>Remove</button>
          </div>
        ))}
      </div>
      {form.images.length < 5 && <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, images: [...f.images, url] }))} />}
      <Button type="submit" disabled={busy}>{id ? 'Save changes' : 'Publish listing'}</Button>
    </form>
  );
}