// FILE: frontend/src/components/civic/DetailsPage.jsx (NEW)
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getRecord } from '../../services/civicService';
import PageHeader from '../common/PageHeader';
import EmptyState from '../common/EmptyState';
import PointMap from '../map/PointMap';

export default function DetailsPage({ resource, backTo, breadcrumb, rows }) {
  const { id } = useParams();
  const [state, setState] = useState({ loading: true, item: null });

  useEffect(() => {
    const controller = new AbortController();
    setState({ loading: true, item: null });
    getRecord(resource, id, controller.signal)
      .then((item) => setState({ loading: false, item }))
      .catch(() => !controller.signal.aborted && setState({ loading: false, item: null }));
    return () => controller.abort();
  }, [resource, id]);

  const { loading, item } = state;
  if (loading) return <p className="p-6 text-sm text-slate-500" role="status">Loading...</p>;
  if (!item) return <div className="max-w-3xl mx-auto px-4"><EmptyState title="Not available" description="This record could not be loaded." /></div>;
  const image = item.image || item.images?.[0];

  return (
    <div>
      <PageHeader title={item.title} breadcrumb={breadcrumb} />
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {image && <img src={image} alt="" className="w-full max-h-96 object-cover rounded-xl" />}
        <p className="whitespace-pre-line text-slate-700">{item.description}</p>
        <dl className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
          {rows(item).filter(([, value]) => value).map(([label, value]) => (
            <div key={label} className="flex gap-3">
              <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
              <dd className="text-[#1E293B]">{value}</dd>
            </div>
          ))}
        </dl>
        <PointMap location={item.location} />
        <Link to={backTo} className="inline-block text-sm text-[#2563EB]">Back to list</Link>
      </div>
    </div>
  );
}