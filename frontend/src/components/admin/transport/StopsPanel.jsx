import { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../common/Button';
import StopFormModal from './StopFormModal';
import { deleteStop } from '../../../services/transportAdminService';

const dangerButton =
  'px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50';
const editButton =
  'px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer';

export default function StopsPanel({ route, onChanged }) {
  const stops = route.stops || [];
  const [modal, setModal] = useState(null); // { stop } while open
  const [deletingId, setDeletingId] = useState(null);

  const nextOrder = stops.length ? Math.max(...stops.map((stop) => stop.order)) + 1 : 1;

  const handleDelete = async (stop) => {
    if (!window.confirm(`Delete stop "${stop.name}"? This cannot be undone.`)) return;
    try {
      setDeletingId(stop._id);
      const response = await deleteStop(stop._id);
      toast.success(response.message || 'Stop deleted.');
      onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not delete the stop.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-xs text-slate-500">
          Stops are shown to users in this order. The route start and end are added automatically.
        </p>
        <Button size="sm" onClick={() => setModal({ stop: null })}>
          + Add Stop
        </Button>
      </div>

      {stops.length === 0 ? (
        <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-5 text-center">
          No stops added yet.
        </p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="text-left font-semibold px-3 py-2.5">Order</th>
                <th className="text-left font-semibold px-3 py-2.5">Stop</th>
                <th className="text-left font-semibold px-3 py-2.5">Area</th>
                <th className="text-left font-semibold px-3 py-2.5">Coordinates</th>
                <th className="text-right font-semibold px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stops.map((stop) => (
                <tr key={stop._id} className="border-t border-slate-100">
                  <td className="px-3 py-2.5 font-semibold text-slate-700">{stop.order}</td>
                  <td className="px-3 py-2.5 text-[#1E293B]">
                    {stop.name}
                    {stop.address && <span className="block text-xs text-slate-500">{stop.address}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">{stop.area || '—'}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {stop.location?.latitude !== null && stop.location?.latitude !== undefined
                      ? `${stop.location.latitude}, ${stop.location.longitude}`
                      : '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button className={editButton} onClick={() => setModal({ stop })}>
                        Edit
                      </button>
                      <button
                        className={dangerButton}
                        disabled={deletingId === stop._id}
                        onClick={() => handleDelete(stop)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <StopFormModal
          route={route}
          stop={modal.stop}
          nextOrder={nextOrder}
          onClose={() => setModal(null)}
          onSaved={onChanged}
        />
      )}
    </div>
  );
}