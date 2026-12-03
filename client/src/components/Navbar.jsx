import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Compass, Network, BookOpen, 
  GraduationCap, ExternalLink
} from 'lucide-react';

export default function Navbar() {
  const navItems = [
    { to: '/', label: 'Campus Navigator', icon: Compass },
    { to: '/analytics', label: 'Graph Topology & Analytics', icon: Network },
    { to: '/discrete-math', label: 'Discrete Math Lab (MM0705)', icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-sky-950 font-black text-sm">
              IITB
            </div>
            <div className="flex flex-col">
              <span className="font-extrabold text-white text-base tracking-tight leading-tight flex items-center gap-2">
                IIT Bombay Campus Navigation
                <span className="text-[10px] font-bold uppercase tracking-wider bg-sky-950 border border-sky-800 text-sky-400 px-2 py-0.5 rounded-full">
                  MM0705
                </span>
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">
                Powai Campus • Discrete Mathematics Graph Theory System
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="flex items-center gap-1 sm:gap-2">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden md:inline">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
