import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User, Heart, Tag, Bus, AlertTriangle, Star, Bell, Settings, Store, Shield
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../context/AppContext';
import { MOCK_BUSINESSES, MOCK_OFFERS, MOCK_REPORTS } from '../utils/mockData';
import { fetchTransportRoutes } from '../services/transportService';
import PageHeader from '../components/common/PageHeader';
import BusinessCard from '../components/business/BusinessCard';
import OfferCard from '../components/business/OfferCard';
import TransportCard from '../components/transport/TransportCard';
import Badge from '../components/common/Badge';
import Button from '../components/common/Button';

export default function UserDashboardPage() {
  const { demoUser, savedBusinesses, savedOffers, savedRoutes } = useApp();
  const [activeTab, setActiveTab] = useState('profile');
  const [allRoutes, setAllRoutes] = useState([]);
  const [routesLoading, setRoutesLoading] = useState(false);

  // Load real transport routes only when the "Saved Routes" tab is opened
  useEffect(() => {
    if (activeTab !== 'routes' || savedRoutes.length === 0) return undefined;
    let cancelled = false;
    setRoutesLoading(true);
    fetchTransportRoutes()
      .then((data) => {
        if (!cancelled) setAllRoutes(data);
      })
      .catch(() => {
        if (!cancelled) setAllRoutes([]);
      })
      .finally(() => {
        if (!cancelled) setRoutesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, savedRoutes.length]);

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'businesses', label: `Saved Businesses (${savedBusinesses.length})`, icon: Heart },
    { id: 'offers', label: `Saved Offers (${savedOffers.length})`, icon: Tag },
    { id: 'routes', label: `Saved Routes (${savedRoutes.length})`, icon: Bus },
    { id: 'reports', label: 'My Reports', icon: AlertTriangle },
    { id: 'reviews', label: 'My Reviews', icon: Star },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings }
  ];

  const myBusinesses = MOCK_BUSINESSES.filter((b) => savedBusinesses.includes(b.id));
  const myOffers = MOCK_OFFERS.filter((o) => savedOffers.includes(o.id));
  const myRoutes = allRoutes.filter((r) => savedRoutes.includes(r._id));

  return (
    <div>
      <PageHeader
        title="Citizen User Dashboard"
        subtitle="Manage your saved Narayanganj businesses, deals, routes & civic reports (Demo UI)."
        breadcrumb="User Dashboard"
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/merchant/dashboard">
              <Button variant="outline" size="sm">
                <Store className="w-4 h-4 text-[#F59E0B]" /> Merchant View
              </Button>
            </Link>
            <Link to="/admin/dashboard">
              <Button variant="outline" size="sm">
                <Shield className="w-4 h-4 text-[#2563EB]" /> Admin View
              </Button>
            </Link>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-2 space-y-1">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium text-left cursor-pointer transition ${
                  activeTab === id
                    ? 'bg-blue-50 text-[#2563EB] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#2563EB] text-white font-bold text-2xl flex items-center justify-center">
                  {demoUser.name[0]?.toUpperCase()}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{demoUser.name}</h2>
                  <p className="text-xs text-slate-500">{demoUser.email} • Narayanganj Resident (Demo)</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
                <div className="bg-slate-50 p-4 rounded-xl">
                  <span className="text-xs text-slate-500">Saved Places</span>
                  <p className="text-2xl font-bold text-[#2563EB]">{savedBusinesses.length}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <span className="text-xs text-slate-500">Saved Deals</span>
                  <p className="text-2xl font-bold text-[#F59E0B]">{savedOffers.length}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-xl">
                  <span className="text-xs text-slate-500">Saved Routes</span>
                  <p className="text-2xl font-bold text-[#16A34A]">{savedRoutes.length}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'businesses' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {myBusinesses.length ? (
                myBusinesses.map((b) => <BusinessCard key={b.id} business={b} />)
              ) : (
                <p className="text-sm text-slate-500 bg-white p-6 rounded-xl border">No saved businesses yet.</p>
              )}
            </div>
          )}

          {activeTab === 'offers' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {myOffers.length ? (
                myOffers.map((o) => <OfferCard key={o.id} offer={o} />)
              ) : (
                <p className="text-sm text-slate-500 bg-white p-6 rounded-xl border">No saved offers yet.</p>
              )}
            </div>
          )}

          {activeTab === 'routes' && (
            <div className="space-y-4">
              {routesLoading ? (
                <p className="text-sm text-slate-500 bg-white p-6 rounded-xl border">Loading saved routes...</p>
              ) : myRoutes.length ? (
                myRoutes.map((r) => <TransportCard key={r._id} route={r} />)
              ) : (
                <p className="text-sm text-slate-500 bg-white p-6 rounded-xl border">No saved transport routes yet.</p>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-bold text-base">My Submitted Civic Reports (Demo)</h3>
              {MOCK_REPORTS.slice(0, 2).map((rep) => (
                <div key={rep.id} className="p-3.5 rounded-xl border border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{rep.title}</p>
                    <p className="text-xs text-slate-500">{rep.area} • {rep.date}</p>
                  </div>
                  <Badge variant="orange">{rep.status}</Badge>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6">
              <h3 className="font-bold text-base mb-3">My Business Reviews (Demo)</h3>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <p className="font-semibold text-sm">Chashara Spice Kitchen (Demo) — ★★★★★</p>
                <p className="text-xs text-slate-600 mt-1">“Great biryani platter and quick service.”</p>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h3 className="font-bold text-base">Notifications (Demo Preview)</h3>
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs">
                🎉 New 25% discount offer available near Chashara!
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                🚌 Bandhan Express sample schedule updated.
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h3 className="font-bold text-base">Account Preferences (Demo)</h3>
              <div className="max-w-md space-y-3">
                <input
                  type="text"
                  defaultValue={demoUser.name}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                />
                <Button size="sm" onClick={() => toast.success('Demo profile settings saved!')}>
                  Save Changes
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}