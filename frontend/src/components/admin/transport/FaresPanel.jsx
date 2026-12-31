import { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../common/Button';
import FareFormModal from './FareFormModal';
import { deleteFare } from '../../../services/transportAdminService';
import { PASSENGER_CATEGORY_LABELS, formatFare } from '../../../services/transportService';

const dangerButton =
  'px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50';
const editButton =
  'px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer';

export default function FaresPanel({ route, onChanged }) {
  const stops = route.stops || [];
  const fares = route.fares || [];
  const [modal, setModal] = useState(null); // { fare } while open
  const [deletingId, setDeletingId] = useState(null);

  const canAddFare = stops.length >= 2;

  const handleDelete = async (fare) => {
    const label = `${fare.fromStop?.name || 'stop'} → ${fare.toStop?.name || 'stop'}`;
    if (!window.confirm(`Delete the fare for ${label}? This cannot be undone.`)) return;
    try {
      setDeletingId(fare._id);
      const response = await deleteFare(fare._id);
      toast.success(response.message || 'Fare deleted.');
      onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not delete the fare.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-xs text-slate-500">
          Fares are set between two stops of this route, so different stop pairs can have different fares.
        </p>
        <Button size="sm" disabled={!canAddFare} onClick={() => setModal({ fare: null })}>
          + Add Fare
        </Button>
      </div>

      {!canAddFare && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3">
          Add at least two stops in the Stops tab before adding fares.
        </p>
      )}

      {fares.length === 0 ? (
        <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-5 text-center">
          No fares added yet.
        </p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="text-left font-semibold px-3 py-2.5">From</th>
                <th className="text-left font-semibold px-3 py-2.5">To</th>
                <th className="text-left font-semibold px-3 py-2.5">Category</th>
                <th className="text-right font-semibold px-3 py-2.5">Fare</th>
                <th className="text-right font-semibold px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {fares.map((fare) => (
                <tr key={fare._id} className="border-t border-slate-100">
                  <td className="px-3 py-2.5 text-[#1E293B]">{fare.fromStop?.name || '—'}</td>
                  <td className="px-3 py-2.5 text-[#1E293B]">
                    {fare.toStop?.name || '—'}
                    {fare.notes && <span className="block text-xs text-slate-500">{fare.notes}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-600">
                    {PASSENGER_CATEGORY_LABELS[fare.passengerCategory] || 'General'}
                  </td>
                  <td className="px-3 py-2.5 text-right font-bold text-[#16A34A]">{formatFare(fare.fare)}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1.5">
                      <button className={editButton} onClick={() => setModal({ fare })}>
                        Edit
                      </button>
                      <button
                        className={dangerButton}
                        disabled={deletingId === fare._id}
                        onClick={() => handleDelete(fare)}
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
        <FareFormModal
          route={route}
          stops={stops}
          fare={modal.fare}
          onClose={() => setModal(null)}
          onSaved={onChanged}
        />
      )}
    </div>
  );
}