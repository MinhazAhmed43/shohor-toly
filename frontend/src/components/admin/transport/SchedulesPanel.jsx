import { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../../common/Button';
import Badge from '../../common/Badge';
import ScheduleFormModal from './ScheduleFormModal';
import { deleteSchedule } from '../../../services/transportAdminService';
import {
  formatTime,
  getScheduleStatusInfo,
  summarizeDays
} from '../../../services/transportService';

const dangerButton =
  'px-2.5 py-1 rounded-lg border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer disabled:opacity-50';
const editButton =
  'px-2.5 py-1 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer';

export default function SchedulesPanel({ route, onChanged }) {
  const schedules = route.schedules || [];
  const [modal, setModal] = useState(null); // { schedule } while open
  const [deletingId, setDeletingId] = useState(null);

  const handleDelete = async (schedule) => {
    if (
      !window.confirm(`Delete the ${formatTime(schedule.departureTime)} schedule? This cannot be undone.`)
    ) {
      return;
    }
    try {
      setDeletingId(schedule._id);
      const response = await deleteSchedule(schedule._id);
      toast.success(response.message || 'Schedule deleted.');
      onChanged();
    } catch (error) {
      toast.error(error.message || 'Could not delete the schedule.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="text-xs text-slate-500">
          A route can have many schedules. Each one runs only on the days you select.
        </p>
        <Button size="sm" onClick={() => setModal({ schedule: null })}>
          + Add Schedule
        </Button>
      </div>

      {schedules.length === 0 ? (
        <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-5 text-center">
          No schedules added yet.
        </p>
      ) : (
        <div className="space-y-3">
          {schedules.map((schedule) => {
            const statusInfo = getScheduleStatusInfo(schedule.status);
            return (
              <div key={schedule._id} className="border border-slate-200 rounded-xl p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-lg font-bold text-[#1E293B]">
                        {formatTime(schedule.departureTime)}
                      </span>
                      {schedule.arrivalTime && (
                        <span className="text-xs text-slate-500">
                          arrives {formatTime(schedule.arrivalTime)}
                        </span>
                      )}
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {schedule.departureLocation} → {schedule.destination}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">Runs: {summarizeDays(schedule.operatingDays)}</p>
                    {schedule.notes && <p className="text-xs text-slate-500 mt-0.5">{schedule.notes}</p>}
                  </div>

                  <div className="flex gap-1.5">
                    <button className={editButton} onClick={() => setModal({ schedule })}>
                      Edit
                    </button>
                    <button
                      className={dangerButton}
                      disabled={deletingId === schedule._id}
                      onClick={() => handleDelete(schedule)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <ScheduleFormModal
          route={route}
          schedule={modal.schedule}
          onClose={() => setModal(null)}
          onSaved={onChanged}
        />
      )}
    </div>
  );
}