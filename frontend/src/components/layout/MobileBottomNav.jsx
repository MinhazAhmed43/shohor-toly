import { NavLink } from 'react-router-dom';
import { Home, Compass, Tag, Bus, User, Store } from 'lucide-react';

export default function MobileBottomNav() {
  const items = [
    { to: '/', label: 'Home', icon: Home },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/deals', label: 'Deals', icon: Tag },
    { to: '/marketplace', label: 'Market', icon: Store },
    { to: '/transport', label: 'Transport', icon: Bus },
    { to: '/dashboard', label: 'Account', icon: User }
  ];

  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 flex justify-around py-1.5">
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-1 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#2563EB]' : 'text-slate-500'
            }`
          }
        >
          <Icon className="w-5 h-5" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}