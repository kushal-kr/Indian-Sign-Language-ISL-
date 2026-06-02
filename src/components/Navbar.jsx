import { Hand, Zap, BookOpen, LayoutGrid, BarChart2, Menu, X } from 'lucide-react';
import { useState } from 'react';

const navItems = [
  { id: 'home', label: 'Home', icon: <Hand size={16} /> },
  { id: 'translator', label: 'Live Translator', icon: <Zap size={16} /> },
  { id: 'learning', label: 'Learning Center', icon: <BookOpen size={16} /> },
  { id: 'dictionary', label: 'Sign Dictionary', icon: <LayoutGrid size={16} /> },
  { id: 'dashboard', label: 'Dashboard', icon: <BarChart2 size={16} /> },
];

export default function Navbar({ currentPage, navigate }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-4 pt-3">
      <div className="max-w-6xl mx-auto">
        <div className="glass rounded-2xl px-5 py-3 flex items-center justify-between">
          {/* Logo */}
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 font-black text-white hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-green-600 flex items-center justify-center shadow-lg">
              <Hand size={16} className="text-white" />
            </div>
            <span className="hidden sm:block gradient-text text-lg">ISL</span>
            <span className="hidden sm:block text-white text-lg">Recognize</span>
          </button>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                  currentPage === item.id
                    ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden text-gray-400 hover:text-white p-1"
            onClick={() => setMobileOpen(v => !v)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden glass rounded-2xl mt-2 p-3 space-y-1">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => { navigate(item.id); setMobileOpen(false); }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  currentPage === item.id
                    ? 'bg-orange-500/20 text-orange-400'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon} {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
