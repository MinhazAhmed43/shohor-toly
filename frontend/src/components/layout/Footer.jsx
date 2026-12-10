import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-14 pb-16 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center font-bold">
                ST
              </div>
              <span className="font-bold text-lg text-[#1E293B]">Shohor Toly</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Your City, Your Deals, Your Journey. Bringing Narayanganj’s local businesses, discounts, public transport, and civic updates together.
            </p>
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-3">
              Phase 2 UI Prototype: Displayed listings, schedules, and contacts use demo data.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-[#1E293B] mb-3">Quick Links</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/explore" className="hover:text-[#2563EB]">Explore City</Link></li>
              <li><Link to="/deals" className="hover:text-[#2563EB]">Deals & Offers</Link></li>
              <li><Link to="/businesses" className="hover:text-[#2563EB]">Business Directory</Link></li>
              <li><Link to="/community" className="hover:text-[#2563EB]">Community Reports</Link></li>
              <li><Link to="/events" className="hover:text-[#2563EB]">Local Events</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-[#1E293B] mb-3">Transport & Dashboards</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/transport" className="hover:text-[#2563EB]">Bus, Train & Launch Hub</Link></li>
              <li><Link to="/emergency" className="hover:text-[#2563EB]">Emergency Directory</Link></li>
              <li><Link to="/merchant/register" className="hover:text-[#2563EB]">Register Your Business</Link></li>
              <li><Link to="/merchant/dashboard" className="hover:text-[#2563EB]">Merchant Dashboard</Link></li>
              <li><Link to="/admin/dashboard" className="hover:text-[#2563EB]">Admin Panel</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-sm text-[#1E293B] mb-3">Contact (Narayanganj HQ)</h4>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>Chashara, Narayanganj 1400, Bangladesh</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span>+880 1700-000000 (Demo)</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span>hello@shohortoly.demo</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 mt-8 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
          <p>© {new Date().getFullYear()} Shohor Toly (শহর তলী). All rights reserved.</p>
          <p>Built for Narayanganj, Bangladesh • Phase 2 Frontend</p>
        </div>
      </div>
    </footer>
  );
}