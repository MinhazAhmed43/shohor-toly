import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { getNeighborhood } from '../../services/neighborhoodService';
import * as api from '../../services/communityService';

export const input = 'w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white';
export const card = 'bg-white border border-slate-200 rounded-2xl p-4 space-y-2';
export const link = 'text-xs text-slate-600 underline';

export const fail = (e) => toast.error(e.errors?.[0]?.message || e.message);

// Loads the neighborhood from the slug, then one paginated list inside it
export function useCommunityList(path, params) {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const [hood, setHood] = useState(null);
  const [state, setState] = useState({ items: [], access: {}, pages: 1, page: 1, loading: true, error: '' });
  const query = JSON.stringify(params);

  const load = useCallback(async (page = 1) => {
    try {
      const { data: n } = await getNeighborhood(slug);
      const res = await api.list(n._id, path, { ...JSON.parse(query), page });
      setHood(n);
      setState((s) => ({
        items: page > 1 ? [...s.items, ...res.data] : res.data,
        access: res.access, pages: res.pagination.pages, page, loading: false, error: ''
      }));
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, [slug, path, query, isAuthenticated]);

  useEffect(() => { load(); }, [load]);

  const run = async (request) => {
    try {
      await request();
      await load();
      return true;
    } catch (e) {
      fail(e);
      return false;
    }
  };
  return { slug, hood, run, load, ...state };
}

export function Tabs({ slug }) {
  return (
    <nav className="flex flex-wrap gap-4 text-sm font-semibold">
      <Link to={`/neighborhoods/${slug}`}>About</Link>
      <Link to={`/neighborhoods/${slug}/members`}>Members</Link>
      <Link to={`/neighborhoods/${slug}/map`}>Map</Link>
      <Link to={`/neighborhoods/${slug}/marketplace`}>Marketplace</Link>
      <Link to={`/neighborhoods/${slug}/feed`}>Feed</Link>
      <Link to={`/neighborhoods/${slug}/help`}>Help</Link>
      <Link to={`/neighborhoods/${slug}/lost-found`}>Lost &amp; Found</Link>
      {['polls', 'events', 'notices'].map((p) => (
        <Link key={p} className="capitalize" to={`/neighborhoods/${slug}/${p}`}>{p}</Link>
      ))}
    </nav>
  );
}