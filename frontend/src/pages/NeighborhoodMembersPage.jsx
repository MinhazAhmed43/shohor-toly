import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import PageHeader from '../components/common/PageHeader';
import Pager from '../components/neighborhood/Pager';
import { Tabs, input, card } from '../components/community/shared';
import { useAuth } from '../context/AuthContext';
import * as api from '../services/neighborhoodService';

export default function NeighborhoodMembersPage() {
  const { slug } = useParams();
  const { isAuthenticated } = useAuth();
  const [hood, setHood] = useState(null);
  const [mine, setMine] = useState(null);
  const [query, setQuery] = useState({ search: '', page: 1 });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false;
    api.getNeighborhood(slug)
      .then(async ({ data }) => {
        const membership = isAuthenticated ? (await api.myMembership(data._id)).data : null;
        if (!ignore) { setHood(data); setMine(membership); }
      })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [slug, isAuthenticated]);

  useEffect(() => {
    if (!hood || !isAuthenticated) return undefined;
    let ignore = false;
    const timer = setTimeout(() => {
      api.listMembers(hood._id, query)
        .then((r) => { if (!ignore) { setResult(r); setError(''); } })
        .catch((e) => { if (!ignore) { setResult(null); setError(e.message); } });
    }, 300);
    return () => { ignore = true; clearTimeout(timer); };
  }, [hood, query, isAuthenticated, version]);

  const toggle = async (e) => {
    try {
      const { data } = await api.setDirectoryPrivacy(hood._id, e.target.checked);
      setMine(data);
      setVersion((v) => v + 1);
      toast.success('Privacy updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Members" subtitle={hood?.name || ''} breadcrumb="Neighborhood" />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <Tabs slug={slug} />
        {!isAuthenticated ? (
          <p className="text-sm text-slate-600">
            Only verified members can see this list. <Link className="underline" to="/login">Log in</Link>
          </p>
        ) : (<>
          {mine?.status === 'approved' && (
            <label className="flex gap-2 text-sm">
              <input type="checkbox" checked={mine.showInDirectory !== false} onChange={toggle} />
              Show me in this directory
            </label>
          )}
          <input aria-label="Search members" placeholder="Search by name" className={input}
            value={query.search} onChange={(e) => setQuery({ search: e.target.value, page: 1 })} />
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!result && !error && <p className="text-sm text-slate-500">Loading...</p>}
          {result?.data.length === 0 && <p className="text-sm text-slate-500">No members found.</p>}
          {result?.data.map((m) => (
            <div key={m._id} className={`${card} flex items-center gap-3`}>
              {m.user?.profileImage
                ? <img src={m.user.profileImage} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
                : <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center font-bold shrink-0">{m.user?.name?.[0]}</div>}
              <div>
                <p className="font-semibold text-sm">{m.user?.name}</p>
                {m.membershipRole === 'local_admin' && <p className="text-xs text-blue-700">Local Admin</p>}
              </div>
            </div>
          ))}
          <Pager pagination={result?.pagination} onChange={(page) => setQuery({ ...query, page })} />
        </>)}
      </div>
    </div>
  );
}