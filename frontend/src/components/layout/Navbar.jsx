import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { MapPin, Search, Menu, X, User, ShieldAlert, LayoutDashboard, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { NARAYANGANJ_AREAS } from '../../utils/mockData';

export default function Navbar() {
  const { selectedArea, setSelectedArea } = useApp();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const navLinks = [
    { to: '/', label: 'Home' },
    { to: '/explore', label: 'Explore' },
    { to: '/deals', label: 'Deals' },
    { to: '/marketplace', label: 'Marketplace' },
    { to: '/businesses', label: 'Businesses' },
    { to: '/transport', label: 'Transport' },
    { to: '/community', label: 'Community' },
    { to: '/neighborhoods', label: 'Neighborhoods' },
    { to: '/events', label: 'Events' },
    { to: '/city-information', label: 'City Info' },
    ...(isAuthenticated ? [{ to: '/chat', label: 'Messages' }] : [])
  ];

  // Determine dashboard route based on authenticated user's role
  const dashboardPath =
    user?.role === 'admin' || user?.role === 'moderator'
      ? '/admin/dashboard'
      : user?.role === 'merchant'
      ? '/merchant/dashboard'
      : '/dashboard';

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/explore?q=${encodeURIComponent(searchQuery.trim())}`);
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="h-16 flex items-center justify-between gap-3">
          {/* Logo + Area Selector */}
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold text-lg">
                ST
              </div>
              <div className="leading-tight">
                <span className="font-bold text-lg text-[#1E293B] block">Shohor Toly</span>
                <span className="text-[11px] text-slate-500 block">Narayanganj</span>
              </div>
            </Link>

            <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200">
              <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
              <select
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                className="bg-transparent text-xs font-medium text-[#1E293B] focus:outline-none cursor-pointer"
                aria-label="Select Area"
              >
                {NARAYANGANJ_AREAS.map((area) => (
                  <option key={area} value={area}>{area}</option>
                ))}
              </select>
            </div>
          </div>


          {/* Right Actions */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              to="/emergency"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> SOS
            </Link>

            {isAuthenticated && user ? (
              <>
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-[#1E293B] hover:bg-slate-200"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" /> Dashboard
                </Link>

                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-[#2563EB] border border-blue-200 hover:bg-blue-100"
                >
                  <span className="w-5 h-5 rounded-full bg-[#2563EB] text-white text-[11px] flex items-center justify-center font-bold">
                    {user.name?.charAt(0).toUpperCase()}
                  </span>
                  <span className="max-w-[95px] truncate">{user.name}</span>
                  <span className="text-[10px] uppercase px-1.5 py-0.2 bg-white rounded text-blue-700 font-bold">
                    {user.role}
                  </span>
                </Link>

                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                  title="Logout"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2563EB] text-white hover:bg-blue-700"
                >
                  <User className="w-3.5 h-3.5" /> Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center justify-center gap-1 pb-2 border-t border-slate-100 pt-2">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50 text-[#2563EB]'
                      : 'text-slate-600 hover:text-[#1E293B] hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search shops, deals, routes..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-[#2563EB]"
            />
          </form>

          <div className="flex items-center gap-2 bg-slate-100 px-3 py-2 rounded-lg">
            <MapPin className="w-4 h-4 text-[#2563EB]" />
            <select
              value={selectedArea}
              onChange={(e) => setSelectedArea(e.target.value)}
              className="bg-transparent text-sm font-medium w-full focus:outline-none"
            >
              {NARAYANGANJ_AREAS.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive ? 'bg-blue-50 text-[#2563EB]' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/emergency"
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-lg text-sm font-semibold text-red-600 bg-red-50"
            >
              Emergency SOS
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-200 flex gap-2">
            {isAuthenticated && user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-semibold bg-blue-50 text-[#2563EB] border border-blue-200"
                >
                  {user.name} ({user.role})
                </Link>
                <Link
                  to={dashboardPath}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg text-sm font-medium border border-slate-300"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-3 py-2 rounded-lg text-sm font-semibold bg-slate-900 text-white"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-semibold bg-[#2563EB] text-white"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg text-sm font-semibold bg-orange-500 text-white"
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}