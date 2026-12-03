import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSocket } from '../../context/SocketContext';
import { 
  Wheat, 
  Bell, 
  User, 
  LogOut, 
  Globe, 
  Sparkles, 
  BarChart3, 
  Clock, 
  ClipboardCheck, 
  FileText,
  UserCheck,
  MapPin
} from 'lucide-react';

export const Navbar = () => {
  const { user, logout, quickLogin } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();
  const { notifications, unreadCount, setUnreadCount } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showPersonaMenu, setShowPersonaMenu] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleQuickSwitch = async (phone) => {
    await quickLogin(phone);
    setShowPersonaMenu(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-sm">
      {/* Indian Tricolor Stripe for Authentic Government Portal Look */}
      <div className="h-1.5 w-full flex">
        <div className="h-full w-1/3 bg-[#FF9933]"></div>
        <div className="h-full w-1/3 bg-white"></div>
        <div className="h-full w-1/3 bg-[#138808]"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          
          {/* Logo & Portal Identity */}
          <Link to="/" className="flex items-center space-x-3.5 group">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center text-white shadow-md shadow-emerald-900/10 group-hover:scale-105 transition-transform">
              <Wheat className="w-7 h-7 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-extrabold text-slate-900 tracking-tight">Kisan<span className="text-emerald-700">Setu</span></span>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 rounded border border-emerald-300">
                  Govt of Punjab
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium hidden sm:block">
                Smart Farmer Procurement Management & Queue Optimization System
              </p>
            </div>
          </Link>

          {/* Navigation Links based on role */}
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            <Link to="/" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 rounded-lg transition">
              {t('home')}
            </Link>

            {user?.role === 'FARMER' && (
              <>
                <Link to="/farmer" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 rounded-lg transition">
                  {t('dashboard')}
                </Link>
                <Link to="/book-slot" className="px-3 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg font-semibold transition">
                  {t('bookSlot')}
                </Link>
                <Link to="/crop-registration" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 rounded-lg transition">
                  {t('cropReg')}
                </Link>
                <Link to="/procurement-history" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 rounded-lg transition">
                  {t('history')}
                </Link>
              </>
            )}

            {user?.role === 'OFFICER' && (
              <>
                <Link to="/officer" className="px-3 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg font-semibold transition">
                  {t('officerDesk')}
                </Link>
              </>
            )}

            {user?.role === 'ADMIN' && (
              <>
                <Link to="/admin" className="px-3 py-2 text-sm font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg font-semibold transition">
                  {t('adminAnalytics')}
                </Link>
              </>
            )}

            <Link to="/live-queue" className="px-3 py-2 text-sm font-medium text-slate-700 hover:text-emerald-700 hover:bg-emerald-50/50 rounded-lg transition flex items-center">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping mr-1.5"></span>
              {t('liveQueue')}
            </Link>

            <Link to="/map" className="px-3 py-2 text-sm font-medium text-sky-800 hover:text-sky-900 hover:bg-sky-50 rounded-lg transition flex items-center">
              <MapPin className="w-4 h-4 mr-1 text-sky-600" />
              {t('storageMap')}
            </Link>

            <Link to="/ai-assistant" className="px-3 py-2 text-sm font-medium text-amber-700 hover:text-amber-800 hover:bg-amber-50 rounded-lg transition flex items-center">
              <Sparkles className="w-4 h-4 mr-1 text-amber-600" />
              {t('aiAssistant')}
            </Link>
          </nav>

          {/* Right Controls: Quick Persona Switcher, Language, Notifications, Auth */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            
            {/* Quick Demo Persona Switcher (Crucial for live presentation & testing) */}
            <div className="relative">
              <button
                onClick={() => setShowPersonaMenu(!showPersonaMenu)}
                className="px-2.5 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg flex items-center space-x-1 shadow-sm transition"
                title="Switch test persona instantly"
              >
                <UserCheck className="w-3.5 h-3.5 text-amber-700" />
                <span className="hidden sm:inline">Demo Switcher</span>
              </button>

              {showPersonaMenu && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-400">1-Click Live Persona Switch</p>
                    <p className="text-xs text-slate-500">Instant login for presentation</p>
                  </div>
                  <button
                    onClick={() => handleQuickSwitch('9876543210')}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 flex flex-col transition"
                  >
                    <span className="font-bold text-slate-800">Sardar Harjit Singh (Farmer)</span>
                    <span className="text-[11px] text-slate-500">Raikot Khurd • Active Token in Queue</span>
                  </button>
                  <button
                    onClick={() => handleQuickSwitch('9812345678')}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 flex flex-col transition"
                  >
                    <span className="font-bold text-slate-800">Smt. Balwinder Kaur (Farmer)</span>
                    <span className="text-[11px] text-slate-500">Samrala • In-Service Weighbridge</span>
                  </button>
                  <button
                    onClick={() => handleQuickSwitch('9876500001')}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 flex flex-col transition"
                  >
                    <span className="font-bold text-slate-800">Sh. Gurpreet Singh (Officer)</span>
                    <span className="text-[11px] text-slate-500">Khanna Mandi • Gate & Weighbridge Desk</span>
                  </button>
                  <button
                    onClick={() => handleQuickSwitch('9999900000')}
                    className="w-full text-left px-4 py-2.5 text-xs hover:bg-emerald-50 flex flex-col transition"
                  >
                    <span className="font-bold text-slate-800">Dr. Manmohan Singh (State Admin)</span>
                    <span className="text-[11px] text-slate-500">State Director • Analytics & Audit</span>
                  </button>
                </div>
              )}
            </div>

            {/* Language Selector */}
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200 text-xs">
              <button
                onClick={() => changeLanguage('pa')}
                className={`px-2 py-1 rounded font-semibold transition ${lang === 'pa' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                ਪੰਜਾਬੀ
              </button>
              <button
                onClick={() => changeLanguage('hi')}
                className={`px-2 py-1 rounded font-semibold transition ${lang === 'hi' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                हिन्दी
              </button>
              <button
                onClick={() => changeLanguage('en')}
                className={`px-2 py-1 rounded font-semibold transition ${lang === 'en' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
              >
                EN
              </button>
            </div>

            {/* Notifications Bell */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    setUnreadCount(0);
                  }}
                  className="relative p-2 text-slate-600 hover:text-emerald-700 hover:bg-slate-100 rounded-lg transition"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-xs font-bold uppercase text-slate-700">Mandi Alerts & Updates</span>
                      <span className="text-[11px] text-emerald-700 font-medium">Real-time Push</span>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-400">No new alerts.</p>
                      ) : (
                        notifications.map((n, i) => (
                          <div key={i} className="px-4 py-2.5 hover:bg-slate-50 transition">
                            <p className="text-xs font-bold text-slate-900">{n.title}</p>
                            <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
                            <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                              {new Date(n.createdAt || Date.now()).toLocaleTimeString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* User Profile or Login */}
            {user ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                <div className="hidden lg:block text-right">
                  <p className="text-xs font-bold text-slate-900 leading-none">{user.name}</p>
                  <span className="text-[10px] font-semibold text-emerald-700 tracking-wider uppercase">
                    {user.role}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  title="Sign Out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-sm transition"
              >
                {t('login')}
              </Link>
            )}

          </div>

        </div>
      </div>
    </header>
  );
};

export default Navbar;
