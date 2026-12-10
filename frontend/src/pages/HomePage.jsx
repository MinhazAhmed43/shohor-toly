import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, MapPin, Tag, Store, Bus, AlertTriangle, Calendar,
  ShieldAlert, ArrowRight, Utensils, Shirt, HeartPulse, Pill,
  ShoppingBag, GraduationCap, Trees, Wrench, PhoneCall
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  NARAYANGANJ_AREAS, CATEGORIES, MOCK_BUSINESSES,
  MOCK_OFFERS, MOCK_TRANSPORT, MOCK_REPORTS, MOCK_EVENTS, MOCK_EMERGENCY
} from '../utils/mockData';
import OfferCard from '../components/business/OfferCard';
import BusinessCard from '../components/business/BusinessCard';
import TransportCard from '../components/transport/TransportCard';
import Badge from '../components/common/Badge';

const ICON_MAP = {
  Utensils, Shirt, HeartPulse, Pill, ShoppingBag, GraduationCap, Trees, Wrench
};

export default function HomePage() {
  const { selectedArea, setSelectedArea } = useApp();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/explore?q=${encodeURIComponent(query)}`);
  };

  const filteredBusinesses =
    selectedArea === 'All Narayanganj'
      ? MOCK_BUSINESSES
      : MOCK_BUSINESSES.filter((b) => b.area === selectedArea);

  return (
    <div>
      {/* 1. Hero Section + 2. Main Search Bar + 3. Location Selector */}
      <section className="bg-gradient-to-br from-blue-600 via-[#2563EB] to-blue-800 text-white py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/15 text-white mb-4">
            <MapPin className="w-3.5 h-3.5 text-[#F59E0B]" /> Exploring Narayanganj • Demo Prototype
          </span>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl mx-auto leading-tight">
            Discover Your City with Shohor Toly
          </h1>
          <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto mt-3">
            Find local businesses, exclusive deals, nearby places and smarter ways to travel.
          </p>

          {/* Search & Location Box */}
          <form
            onSubmit={handleSearch}
            className="mt-7 max-w-3xl mx-auto bg-white p-2 rounded-2xl shadow-lg flex flex-col sm:flex-row gap-2 text-[#1E293B]"
          >
            <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-xl sm:w-56 shrink-0">
              <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" />
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="bg-transparent text-sm font-medium w-full focus:outline-none cursor-pointer"
              >
                {NARAYANGANJ_AREAS.map((area) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>

            <div className="flex-1 flex items-center px-3">
              <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search restaurants, offers, hospitals, bus routes..."
                className="w-full py-2 text-sm focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-600 text-white font-semibold text-sm transition cursor-pointer shrink-0"
            >
              Search City
            </button>
          </form>

          {/* Quick Action Pills */}
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
            <Link to="/deals" className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition">
              🔥 Today’s Hot Deals
            </Link>
            <Link to="/transport" className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 transition">
              🚌 Narayanganj → Dhaka Routes
            </Link>
            <Link to="/emergency" className="px-3 py-1.5 rounded-full bg-red-500/80 hover:bg-red-500 transition">
              🚨 Emergency Directory
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Quick Category Navigation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base sm:text-lg">Browse by Category</h2>
            <Link to="/explore" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Explore All →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {CATEGORIES.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || Store;
              return (
                <Link
                  key={cat.id}
                  to={`/explore?category=${cat.id}`}
                  className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-blue-50 hover:border-blue-200 text-center transition group"
                >
                  <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center mx-auto mb-2 text-[#2563EB] group-hover:scale-105 transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <p className="text-xs font-semibold text-[#1E293B] line-clamp-1">{cat.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{cat.nameBn}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Today's Best Deals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Tag className="w-5 h-5 text-[#F59E0B]" />
              <h2 className="text-xl sm:text-2xl font-bold">Today’s Best Deals</h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Demo local discounts & coupons from Narayanganj merchants
            </p>
          </div>
          <Link to="/deals" className="text-sm font-semibold text-[#2563EB] flex items-center gap-1 hover:underline">
            All Deals <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MOCK_OFFERS.map((offer) => (
            <OfferCard key={offer.id} offer={offer} />
          ))}
        </div>
      </section>

      {/* 6. Popular Local Businesses & 7. Explore Nearby Places */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="flex items-center justify-between mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-[#2563EB]" />
              <h2 className="text-xl sm:text-2xl font-bold">
                Popular Places in {selectedArea}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Verified local restaurants, shops, clinics & hangouts (Demo Data)
            </p>
          </div>
          <Link to="/businesses" className="text-sm font-semibold text-[#2563EB] flex items-center gap-1 hover:underline">
            Directory <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {(filteredBusinesses.length ? filteredBusinesses : MOCK_BUSINESSES)
            .slice(0, 3)
            .map((biz) => (
              <BusinessCard key={biz.id} business={biz} />
            ))}
        </div>
      </section>

      {/* 8. Public Transport Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Bus className="w-5 h-5 text-[#2563EB]" />
                <h2 className="text-xl sm:text-2xl font-bold">Public Transport Hub</h2>
                <Badge variant="blue">Sample Schedules</Badge>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                Compare Bus, Train & Launch routes from Narayanganj. Status badges are UI previews.
              </p>
            </div>
            <Link
              to="/transport"
              className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold hover:bg-blue-700 self-start"
            >
              Search All Routes
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {MOCK_TRANSPORT.slice(0, 2).map((route) => (
              <TransportCard key={route.id} route={route} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. Community Updates & 10. Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Community Updates */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
              <h2 className="text-xl font-bold">Community Updates</h2>
            </div>
            <Link to="/community" className="text-xs font-semibold text-[#2563EB] hover:underline">
              Report Issue →
            </Link>
          </div>
          <div className="space-y-3">
            {MOCK_REPORTS.map((rep) => (
              <Link
                key={rep.id}
                to={`/community/${rep.id}`}
                className="block bg-white p-4 rounded-xl border border-slate-200 hover:border-blue-300 transition"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge variant="gray">{rep.category}</Badge>
                  <Badge
                    variant={
                      rep.status === 'Resolved'
                        ? 'green'
                        : rep.status === 'Under Review'
                        ? 'orange'
                        : 'blue'
                    }
                  >
                    {rep.status}
                  </Badge>
                </div>
                <h3 className="font-semibold text-sm text-[#1E293B] mt-1">{rep.title}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-1">{rep.description}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Upcoming Events */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#16A34A]" />
              <h2 className="text-xl font-bold">Upcoming City Events</h2>
            </div>
            <Link to="/events" className="text-xs font-semibold text-[#2563EB] hover:underline">
              All Events →
            </Link>
          </div>
          <div className="space-y-3">
            {MOCK_EVENTS.map((ev) => (
              <Link
                key={ev.id}
                to={`/events/${ev.id}`}
                className="flex gap-3 bg-white p-3.5 rounded-xl border border-slate-200 hover:border-blue-300 transition"
              >
                <img
                  src={ev.image}
                  alt={ev.title}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <Badge variant="green">{ev.category}</Badge>
                  <h3 className="font-semibold text-sm text-[#1E293B] mt-1 truncate">{ev.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{ev.date} • {ev.venue}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Emergency Quick Access */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 mt-12">
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-red-900">
                  Emergency Quick Access (Demo Directory)
                </h2>
                <p className="text-xs text-red-700">
                  Placeholder emergency contacts for UI testing — always verify official numbers in emergencies.
                </p>
              </div>
            </div>
            <Link
              to="/emergency"
              className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 self-start"
            >
              Open Full Emergency Directory
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MOCK_EMERGENCY.slice(0, 3).map((item) => (
              <div key={item.id} className="bg-white p-3.5 rounded-xl border border-red-100 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-semibold text-red-600">{item.category}</span>
                  <h3 className="font-bold text-sm text-[#1E293B] truncate">{item.name}</h3>
                  <p className="text-xs text-slate-500">{item.phone}</p>
                </div>
                <PhoneCall className="w-4 h-4 text-red-600 shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}