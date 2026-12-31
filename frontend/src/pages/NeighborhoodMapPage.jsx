import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { MapContainer, TileLayer, CircleMarker, Popup, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import PageHeader from '../components/common/PageHeader';
import Button from '../components/common/Button';
import { Tabs, input, card, fail } from '../components/community/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/neighborhoodService';
import { DEFAULT_MAP_CENTER, OSM_ATTRIBUTION, OSM_TILE_URL, createPickerIcon } from '../utils/transportMapUtils';

const TYPES = {
  hospital: ['Hospitals', '#DC2626'], clinic: ['Clinics', '#EA580C'],
  pharmacy: ['Pharmacies', '#16A34A'], school: ['Schools', '#2563EB'],
  mosque: ['Mosques', '#0D9488'], market: ['Markets', '#CA8A04'],
  park: ['Parks', '#65A30D'], transport: ['Transport stops', '#7C3AED']
};
const EMPTY = { name: '', category: 'hospital', address: '', latitude: '', longitude: '' };

const toPoint = (p) => [p.latitude, p.longitude];

function ClickHandler({ onPick }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6))
  });
  return null;
}

export default function NeighborhoodMapPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const [hood, setHood] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data: n } = await api.getNeighborhood(slug);
      const res = await api.getMap(n._id);
      setHood(n);
      setData(res.data);
      setError('');
    } catch (e) {
      setError(e.message);
    }
  }, [slug, isAuthenticated]);

  useEffect(() => { setData(null); setEditing(null); setForm(EMPTY); load(); }, [load]);

  if (error) return <p className="p-8 text-center text-red-600">{error}</p>;
  if (!data) return <div className="max-w-3xl mx-auto m-6 h-80 rounded-2xl bg-slate-100 animate-pulse" />;

  const shown = data.places.filter((p) => filter === 'all' || p.category === filter);
  const known = data.center || data.places[0]?.location;
  const center = known ? toPoint(known) : [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng];
  const picked = form.latitude !== '' && form.longitude !== ''
    && Number.isFinite(Number(form.latitude)) && Number.isFinite(Number(form.longitude));
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) await api.updatePlace(hood._id, editing, form);
      else await api.addPlace(hood._id, form);
      toast.success(editing ? 'Place updated' : 'Place added');
      reset();
      await load();
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => { setForm(EMPTY); setEditing(null); };
  const edit = (place) => {
    setEditing(place._id);
    setForm({
      name: place.name, category: place.category, address: place.address,
      latitude: place.location.latitude, longitude: place.location.longitude
    });
    setTimeout(() => document.getElementById('place-form')?.scrollIntoView({ behavior: 'smooth' }), 0);
  };

  const remove = async (place) => {
    if (!window.confirm(`Delete ${place.name}?`)) return;
    try {
      await api.deletePlace(hood._id, place._id);
      toast.success('Deleted');
      if (place._id === editing) reset();
      await load();
    } catch (err) {
      fail(err);
    }
  };

  return (
    <div>
      <PageHeader title={`${hood.name} map`} subtitle="Important local places" breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        <select aria-label="Category" className={input} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">All places</option>
          {data.categories.map((c) => <option key={c} value={c}>{TYPES[c][0]}</option>)}
        </select>

        {known || data.canManage ? (
          <div className="relative z-0 h-96 rounded-2xl overflow-hidden border border-slate-200">
            <MapContainer key={hood._id} center={center} zoom={15} style={{ height: '100%' }}>
              <TileLayer attribution={OSM_ATTRIBUTION} url={OSM_TILE_URL} />
              {data.canManage && (
                <ClickHandler onPick={(latitude, longitude) => setForm((f) => ({ ...f, latitude, longitude }))} />
              )}
              {shown.map((p) => (
                <CircleMarker key={`${p.source}-${p._id}`} center={toPoint(p.location)} radius={8}
                  pathOptions={{ color: TYPES[p.category][1], fillOpacity: 0.8 }}>
                  <Popup>
                    <b>{p.name}</b><br />{TYPES[p.category][0]}<br />{p.address}
                    {p.source === 'business' && <><br /><Link to={`/businesses/${p.slug}`}>View business</Link></>}
                  </Popup>
                </CircleMarker>
              ))}
              {data.canManage && picked && (
                <Marker position={[Number(form.latitude), Number(form.longitude)]} icon={createPickerIcon()} />
              )}
            </MapContainer>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Location information is not available yet.</p>
        )}
        <p className="text-xs text-slate-500">Positions show places only. Exact neighborhood boundaries are not available.</p>

        {!shown.length && <p className="text-sm text-slate-500">No places in this category yet.</p>}
        <ul className="space-y-2">
          {shown.map((p) => (
            <li key={`${p.source}-${p._id}`} className="bg-white border border-slate-200 rounded-xl p-3 flex justify-between gap-2 text-sm">
              <div>
                <p className="font-semibold">{p.name}</p>
                <p className="text-xs text-slate-500">{TYPES[p.category][0]}{p.address && `, ${p.address}`}</p>
              </div>
              {data.canManage && p.source === 'admin' && (
                <div className="flex gap-2 items-start">
                  <Button size="sm" variant="outline" onClick={() => edit(p)}>Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => remove(p)}>Delete</Button>
                </div>
              )}
            </li>
          ))}
        </ul>

        {data.canManage && (
          <form id="place-form" onSubmit={save} className={card}>
            <h3 className="font-bold text-sm">{editing ? 'Edit place' : 'Add a place'}</h3>
            <p className="text-xs text-slate-500">Click the map to choose the position.</p>
            <input required aria-label="Name" placeholder="Name" maxLength={140} className={input}
              value={form.name} onChange={set('name')} />
            <select aria-label="Place category" className={input} value={form.category} onChange={set('category')}>
              {data.categories.map((c) => <option key={c} value={c}>{TYPES[c][0]}</option>)}
            </select>
            <input aria-label="Address" placeholder="Address (optional)" maxLength={300} className={input}
              value={form.address} onChange={set('address')} />
            <div className="grid grid-cols-2 gap-2">
              <input required aria-label="Latitude" placeholder="Latitude" type="number" step="any" className={input}
                value={form.latitude} onChange={set('latitude')} />
              <input required aria-label="Longitude" placeholder="Longitude" type="number" step="any" className={input}
                value={form.longitude} onChange={set('longitude')} />
            </div>
            <Button type="submit" disabled={busy}>{editing ? 'Save changes' : 'Add place'}</Button>
            {editing && <Button type="button" variant="outline" onClick={reset}>Cancel</Button>}
          </form>
        )}
      </div>
    </div>
  );
}