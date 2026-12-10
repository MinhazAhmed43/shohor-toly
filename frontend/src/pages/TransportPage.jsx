import { useState } from 'react';
import { Bus, Train, Ship, Search, ArrowLeftRight, Info } from 'lucide-react';
import { MOCK_TRANSPORT } from '../utils/mockData';
import PageHeader from '../components/common/PageHeader';
import TransportCard from '../components/transport/TransportCard';
import EmptyState from '../components/common/EmptyState';

export default function TransportPage() {
  const [activeType, setActiveType] = useState('All'); // 'All' | 'Bus' | 'Train' | 'Launch'
  const [fromCity, setFromCity] = useState('');
  const [toCity, setToCity] = useState('');
  const [journeyDate, setJourneyDate] = useState('2026-12-08');

  const swapLocations = () => {
    const temp = fromCity;
    setFromCity(toCity);
    setToCity(temp);
  };

  const filteredRoutes = MOCK_TRANSPORT.filter((route) => {
    const matchType = activeType === 'All' || route.type === activeType;
    const matchFrom =
      !fromCity.trim() ||
      route.from.toLowerCase().includes(fromCity.toLowerCase()) ||
      route.stops.some((s) => s.toLowerCase().includes(fromCity.toLowerCase()));
    const matchTo =
      !toCity.trim() ||
      route.to.toLowerCase().includes(toCity.toLowerCase()) ||
      route.stops.some((s) => s.toLowerCase().includes(toCity.toLowerCase()));
    return matchType && matchFrom && matchTo;
  });

  const tabs = [
    { id: 'All', label: 'All Modes', icon: null },
    { id: 'Bus', label: 'Bus', icon: Bus },
    { id: 'Train', label: 'Train', icon: Train },
    { id: 'Launch', label: 'Launch', icon: Ship }
  ];

  return (
    <div>
      <PageHeader
        title="Public Transport Hub"
        subtitle="Explore Bus, Train & Launch routes, sample fares, and stops across Narayanganj."
        breadcrumb="Transport"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Disclaimer Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 mb-6 flex items-start gap-2.5 text-xs sm:text-sm text-amber-900">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p>
            <strong>Frontend Demo Data:</strong> Routes, fares, and status badges (LIVE GPS, VERIFIED UPDATE, ESTIMATED, SCHEDULED) are sample UI representations for Phase 2 and do not reflect live real-time schedules.
          </p>
        </div>

        {/* Route Search Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs mb-6">
          {/* Transport Mode Tabs */}
          <div className="flex flex-wrap gap-2 mb-4 pb-4 border-b border-slate-100">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveType(t.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition ${
                    activeType === t.id
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {Icon && <Icon className="w-4 h-4" />}
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Interactive From / To / Date Search */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label className="text-xs font-semibold text-slate-500 block mb-1">From</label>
              <input
                type="text"
                value={fromCity}
                onChange={(e) => setFromCity(e.target.value)}
                placeholder="e.g. Chashara, Narayanganj"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="md:col-span-1 flex justify-center">
              <button
                type="button"
                onClick={swapLocations}
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer"
                title="Swap From and To"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <div className="md:col-span-4">
              <label className="text-xs font-semibold text-slate-500 block mb-1">To</label>
              <input
                type="text"
                value={toCity}
                onChange={(e) => setToCity(e.target.value)}
                placeholder="e.g. Gulistan, Kamalapur, Munshiganj"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="md:col-span-3">
              <label className="text-xs font-semibold text-slate-500 block mb-1">Journey Date</label>
              <input
                type="date"
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>
        </div>

        {/* Results */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-[#1E293B]">
            Sample Transport Results ({filteredRoutes.length})
          </h2>
          {(fromCity || toCity || activeType !== 'All') && (
            <button
              onClick={() => {
                setFromCity('');
                setToCity('');
                setActiveType('All');
              }}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Reset Search
            </button>
          )}
        </div>

        {filteredRoutes.length === 0 ? (
          <EmptyState
            title="No sample routes matched"
            description="Try searching for Chashara, Gulistan, Kamalapur, or Munshiganj."
            actionLabel="Show All Sample Routes"
            onAction={() => {
              setFromCity('');
              setToCity('');
              setActiveType('All');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredRoutes.map((route) => (
              <TransportCard key={route.id} route={route} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}