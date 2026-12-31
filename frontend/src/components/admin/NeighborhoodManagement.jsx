import ImageUpload from '../common/ImageUpload';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../api/apiClient';
import * as api from '../../services/neighborhoodService';
import Button from '../common/Button';
import Modal from '../common/Modal';
import MembershipPanel from '../neighborhood/MembershipPanel';
import StatusBadge from '../neighborhood/StatusBadge';
import Pager from '../neighborhood/Pager';
import AdminStatsPanel from '../neighborhood/AdminStatsPanel';
import LocalAdminPanel from '../neighborhood/LocalAdminPanel';

const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';
const EMPTY = { name: '', ward: '', city: 'Narayanganj', area: '', description: '', address: '', coverImage: '' };

export default function NeighborhoodManagement() {
  const [query, setQuery] = useState({ search: '', status: '', page: 1 });
  const [result, setResult] = useState(null);
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [areas, setAreas] = useState([]);
  const [showStats, setShowStats] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    apiClient.get('/areas').then((r) => setAreas(r.data)).catch(() => toast.error('Could not load areas'));
  }, []);

  const load = useCallback(() => {
    api.adminList(query).then(setResult).catch((e) => toast.error(e.message));
  }, [query]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    const body = Object.fromEntries(Object.keys(EMPTY).map((k) => [k, form[k] || '']));
    try {
      await api.adminSave(form._id, body);
      toast.success('Saved');
      setForm(null);
      load();
    } catch (e) {
      toast.error(e.errors?.[0]?.message || e.message);
    }
  };

  const toggle = async (n) => {
    const status = n.status === 'active' ? 'inactive' : 'active';
    if (!window.confirm(`Set "${n.name}" ${status}?`)) return;
    try {
      await api.adminStatus(n._id, status);
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <section className="space-y-3">
      <Button variant="outline" size="sm" onClick={() => setShowStats(!showStats)}>
        {showStats ? 'Hide platform statistics' : 'Show platform statistics'}
      </Button>
      {showStats && <AdminStatsPanel />}
      <div className="flex flex-col sm:flex-row gap-2">
        <input aria-label="Search" placeholder="Search" className={input} value={query.search}
          onChange={(e) => setQuery({ ...query, search: e.target.value, page: 1 })} />
        <select aria-label="Status" className={input} value={query.status}
          onChange={(e) => setQuery({ ...query, status: e.target.value, page: 1 })}>
          <option value="">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <Button onClick={() => setForm(EMPTY)}>Create</Button>
      </div>
      {result?.data.length === 0 && <p className="text-sm text-slate-500">No neighborhoods yet.</p>}
      {result?.data.map((n) => (
        <div key={n._id} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap justify-between gap-2">
          <p className="text-sm font-semibold">{n.name} (Ward {n.ward}) <StatusBadge status={n.status} /></p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setForm(n)}>Edit</Button>
            <Button size="sm" variant="outline" onClick={() => toggle(n)}>{n.status === 'active' ? 'Deactivate' : 'Activate'}</Button>
            <Button size="sm" onClick={() => setSelected(n)}>Members</Button>
          </div>
        </div>
      ))}
      <Pager pagination={result?.pagination} onChange={(page) => setQuery({ ...query, page })} />
      {selected && (
        <div className="border-t border-slate-200 pt-4 space-y-2">
          <h3 className="font-bold">{selected.name}: members</h3>
          <AdminStatsPanel key={`s-${selected._id}-${version}`} neighborhoodId={selected._id} />
          <LocalAdminPanel key={`a-${selected._id}`} neighborhoodId={selected._id}
            onChange={() => setVersion((v) => v + 1)} />
          <MembershipPanel key={`m-${selected._id}-${version}`} neighborhoodId={selected._id} isMainAdmin />
        </div>
      )}
      <Modal isOpen={Boolean(form)} onClose={() => setForm(null)} title={form?._id ? 'Edit Neighborhood' : 'Create Neighborhood'}>
        {form && (
          <div className="space-y-3">
            {Object.keys(EMPTY).map((k) => (
              <label key={k} className="block text-sm capitalize">
                {k === 'coverImage' ? 'Cover image (https link)' : k}
                {k === 'area' ? (
                  <select className={input} value={form.area || ''} onChange={(e) => setForm({ ...form, area: e.target.value })}>
                    <option value="">No area</option>
                    {areas.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                  </select>
                ) : (
                  <>
                  <input className={input} value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  {k === 'coverImage' && <ImageUpload onUploaded={(url) => setForm((f) => ({ ...f, coverImage: url }))} />}
                  </>
                  
                )}
              </label>
            ))}
            <Button onClick={save}>Save</Button>
          </div>
        )}
      </Modal>
    </section>
  );
}