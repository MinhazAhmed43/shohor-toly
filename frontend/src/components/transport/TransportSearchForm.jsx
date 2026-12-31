import { Search, ArrowLeftRight, Bus, Train, Ship } from 'lucide-react';
import Button from '../common/Button';
import { TRANSPORT_TABS, todayISO } from '../../services/transportService';

const TAB_ICONS = { bus: Bus, train: Train, launch: Ship };

const inputClass =
  'w-full px-3.5 py-2.5 text-sm rounded-xl border bg-white focus:outline-none focus:border-[#2563EB]';

// The search box of the Transport page. The page owns the values; this only shows them.
//   values = { from, to, type, date }     errors = { from, to, date }
//   typeCounts = { bus: 2, train: 1, launch: 0 } (optional, shown next to each type)
export default function TransportSearchForm({
  values,
  errors,
  loading,
  typeCounts,
  hasFilters,
  onChange,
  onTypeChange,
  onSwap,
  onSubmit,
  onReset
}) {
  const fieldClass = (name) => `${inputClass} ${errors[name] ? 'border-red-400' : 'border-slate-300'}`;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs mb-6"
    >
      <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-slate-100">
        {TRANSPORT_TABS.map((tab) => {
          const Icon = TAB_ICONS[tab.id];
          const count = typeCounts && tab.id !== 'all' ? typeCounts[tab.id] : undefined;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTypeChange(tab.id)}
              aria-pressed={values.type === tab.id}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition ${
                values.type === tab.id
                  ? 'bg-[#2563EB] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {Icon && <Icon className="w-4 h-4" />}
              {tab.label}
              {count !== undefined && <span className="opacity-75">({count})</span>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
        <div className="md:col-span-4">
          <label htmlFor="transport-from" className="text-xs font-semibold text-slate-500 block mb-1">
            From
          </label>
          <input
            id="transport-from"
            type="text"
            value={values.from}
            onChange={(event) => onChange('from', event.target.value)}
            placeholder="Starting location, e.g. Chashara"
            maxLength={100}
            autoComplete="off"
            className={fieldClass('from')}
          />
          {errors.from && <p className="text-xs text-red-600 mt-1">{errors.from}</p>}
        </div>

        <div className="md:col-span-1 flex justify-center md:pt-6">
          <button
            type="button"
            onClick={onSwap}
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
            title="Swap From and To"
            aria-label="Swap From and To"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="transport-to" className="text-xs font-semibold text-slate-500 block mb-1">
            To
          </label>
          <input
            id="transport-to"
            type="text"
            value={values.to}
            onChange={(event) => onChange('to', event.target.value)}
            placeholder="Destination, e.g. Gulistan"
            maxLength={100}
            autoComplete="off"
            className={fieldClass('to')}
          />
          {errors.to && <p className="text-xs text-red-600 mt-1">{errors.to}</p>}
        </div>

        <div className="md:col-span-3">
          <label htmlFor="transport-date" className="text-xs font-semibold text-slate-500 block mb-1">
            Travel Date
          </label>
          <input
            id="transport-date"
            type="date"
            min={todayISO()}
            value={values.date}
            onChange={(event) => onChange('date', event.target.value)}
            className={fieldClass('date')}
          />
          {errors.date && <p className="text-xs text-red-600 mt-1">{errors.date}</p>}
        </div>
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
        <p className="text-xs text-slate-500">
          Fill both From and To to find routes between two places (stops on the way are included). The travel
          date shows only the departures that run on that day. Leave From and To empty to see all routes.
        </p>
        <div className="flex items-center gap-3">
          {hasFilters && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Clear Search
            </button>
          )}
          <Button type="submit" size="lg" disabled={loading} className="w-full sm:w-auto">
            <Search className="w-4 h-4" />
            Search
          </Button>
        </div>
      </div>
    </form>
  );
}