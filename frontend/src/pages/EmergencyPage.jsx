import { useState } from 'react';
import { PhoneCall, MapPin, ShieldAlert, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { MOCK_EMERGENCY } from '../utils/mockData';
import PageHeader from '../components/common/PageHeader';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

const EMERGENCY_CATEGORIES = [
  'All',
  'Hospitals',
  'Ambulance',
  'Fire Service',
  'Police',
  'Pharmacies',
  'Blood Donation'
];

export default function EmergencyPage() {
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');

  const filtered = MOCK_EMERGENCY.filter((item) => {
    const matchCat = category === 'All' || item.category === category;
    const matchSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.area.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div>
      <PageHeader
        title="Emergency Directory (Narayanganj)"
        subtitle="Quick access layout for hospitals, ambulance, fire service, police & blood banks."
        breadcrumb="Emergency"
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* Clear Placeholder Disclaimer */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3 text-xs sm:text-sm text-red-900">
          <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p>
            <strong>Demo Contact Placeholders Only:</strong> Phone numbers displayed below are placeholder records for Phase 2 UI development. Do not rely on demo numbers during real emergencies.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 mb-6 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search hospital, police, blood bank..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EMERGENCY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  category === cat ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <Badge variant="red">{item.category}</Badge>
                  {item.is24x7 && <Badge variant="green">24/7</Badge>}
                </div>
                <h3 className="font-bold text-base text-[#1E293B]">{item.name}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1 mt-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" /> {item.address}
                </p>
                <p className="text-sm font-mono font-semibold text-[#1E293B] mt-3 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                  {item.phone}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1 bg-red-600 hover:bg-red-700"
                  onClick={() => toast('Demo placeholder number — calling disabled in UI prototype.')}
                >
                  <PhoneCall className="w-3.5 h-3.5" /> Contact Preview
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}