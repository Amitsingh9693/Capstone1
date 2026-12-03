import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { 
  Wheat, 
  Clock, 
  MapPin, 
  ShieldCheck, 
  Calendar, 
  Truck, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  TrendingUp,
  CreditCard,
  Snowflake,
  Navigation,
  ExternalLink
} from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../../utils/locationUtils';

export const LandingPage = () => {
  const { user, quickLogin } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [centres, setCentres] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/centres'),
      api.get('/crops')
    ])
      .then(([resCentres, resCrops]) => {
        setCentres(resCentres.data.data || []);
        setCrops(resCrops.data.data || []);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handlePersona = async (phone) => {
    await quickLogin(phone);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Official MSP Announcement Strip */}
      <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-semibold overflow-hidden border-b border-amber-600 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="bg-slate-900 text-amber-300 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
              OFFICIAL MSP 2026-27
            </span>
            <span>
              Wheat: ₹2,275/qtl (Moisture limit 12%) • Paddy (Common): ₹2,320/qtl • Mustard: ₹5,650/qtl
            </span>
          </div>
          <span className="text-[11px] font-medium hidden md:inline">
            Aadhaar-Linked DBT Direct Bank Credit Active
          </span>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-emerald-900 via-emerald-800 to-emerald-950 text-white py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-emerald-700/60 border border-emerald-500/40 rounded-full text-xs font-semibold text-emerald-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>AI-Optimized Mandi Queue & Slot Reservation</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Transparent, Hassle-Free <br />
              <span className="text-amber-400">Crop Procurement</span> for Farmers
            </h1>

            <p className="text-emerald-100 text-base sm:text-lg max-w-xl leading-relaxed">
              No more standing in unorganized tractor queues for days. Pre-book your procurement slot, track real-time weighbridge status, and receive direct MSP credit via PFMS DBT.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 pt-2">
              {user ? (
                <Link
                  to={user.role === 'FARMER' ? '/farmer' : (user.role === 'OFFICER' ? '/officer' : '/admin')}
                  className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl shadow-lg shadow-amber-950/20 flex items-center space-x-2 transition"
                >
                  <span>Go to My Dashboard ({user.role})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="px-6 py-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-xl shadow-lg shadow-amber-950/20 flex items-center space-x-2 transition"
                  >
                    <span>Farmer Sign In & Book Slot</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/live-queue"
                    className="px-6 py-3.5 bg-emerald-700/80 hover:bg-emerald-700 text-white font-semibold rounded-xl border border-emerald-500/40 flex items-center space-x-2 transition"
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping"></span>
                    <span>View Live Mandi Queue</span>
                  </Link>
                </>
              )}
            </div>

            {/* Quick Demo Switcher Strip for Viva / Evaluation */}
            <div className="pt-6 border-t border-emerald-700/50">
              <p className="text-xs font-semibold text-emerald-300 uppercase tracking-wider mb-2">
                1-Click Instant Demo Login (For Examiners / Evaluators):
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => handlePersona('9876543210')}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg border border-white/20 transition flex items-center space-x-1.5"
                >
                  <span>🚜 Sardar Harjit Singh (Farmer)</span>
                </button>
                <button
                  onClick={() => handlePersona('9876500001')}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg border border-white/20 transition flex items-center space-x-1.5"
                >
                  <span>⚖️ Sh. Gurpreet Singh (Mandi Officer)</span>
                </button>
                <button
                  onClick={() => handlePersona('9999900000')}
                  className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-lg border border-white/20 transition flex items-center space-x-1.5"
                >
                  <span>📊 Dr. Manmohan Singh (State Admin)</span>
                </button>
              </div>
            </div>

          </div>

          {/* Right Hero: Live Live Digital Mandi Status Card */}
          <div className="lg:col-span-5">
            <div className="bg-slate-900/90 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl backdrop-blur-md text-white">
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Khanna Central Mandi</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Live Queue Board</span>
              </div>

              <div className="my-6 text-center">
                <span className="text-xs uppercase font-semibold text-slate-400 tracking-widest">Now Serving at Weighbridge #1</span>
                <div className="text-5xl font-extrabold text-amber-400 font-mono tracking-tight my-2">
                  TK-001
                </div>
                <p className="text-xs text-slate-300 font-medium">Vehicle: PB-10-BG-8842 • Tractor Trolley</p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-800 text-xs">
                <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
                  <span className="text-slate-400 block text-[11px]">Next in Line</span>
                  <span className="font-bold text-emerald-300 text-sm font-mono">TK-002</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">Est. wait: ~20 mins</span>
                </div>
                <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/50">
                  <span className="text-slate-400 block text-[11px]">Active Weighbridges</span>
                  <span className="font-bold text-white text-sm">3 Certified Scales</span>
                  <span className="block text-[10px] text-emerald-400 mt-0.5">100% Operational</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
                <span>Avg. Cycle Time: 20 min</span>
                <Link to="/live-queue" className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center">
                  Full Mandi Board →
                </Link>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3 Core Pillars */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            How KisanSetu Transforms Crop Procurement
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Engineered in adherence to the Punjab Agricultural Produce Markets blueprint.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-lg mb-4">
              <Calendar className="w-6 h-6 text-emerald-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Atomic Capacity Reservation</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Centres configure strict hourly truck capacities. Database conditional atomic locks guarantee zero overbooking, eliminating 2-3 day tractor gridlocks outside the mandi.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-lg mb-4">
              <Clock className="w-6 h-6 text-amber-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">AI-Driven Queue Optimization</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Predictive machine learning models estimate exact weighbridge waiting times with uncertainty intervals (±5m), so farmers arrive precisely when their token is called.
            </p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition">
            <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-lg mb-4">
              <CreditCard className="w-6 h-6 text-blue-700" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Digital J-Form & DBT Tracking</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Instant digital J-Form certificate generated upon weighment and quality certification. Payment status tracked through PFMS direct benefit transfer with full audit logging.
            </p>
          </div>

        </div>
      </section>

      {/* Active Procurement Mandis Section */}
      <section className="bg-slate-100 py-16 px-4 sm:px-6 lg:px-8 border-y border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Procurement Centres & Real-Time Availability</h2>
              <p className="text-xs text-slate-500 mt-1">Live queue status and slot availability across participating APMC yards</p>
            </div>
            <div className="flex items-center space-x-2">
              <Link
                to="/map"
                className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center space-x-1.5 transition"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>View Map & Cool Storage</span>
              </Link>
              <Link
                to="/book-slot"
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg shadow-sm transition"
              >
                Book a Mandi Slot →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {centres.map((c) => (
              <div key={c._id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            c.facilityType === 'COOL_STORAGE'
                              ? 'text-sky-800 bg-sky-50 border-sky-200'
                              : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                          }`}
                        >
                          {c.code}
                        </span>
                        {c.facilityType === 'COOL_STORAGE' && (
                          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-2 py-0.5 rounded flex items-center space-x-1">
                            <Snowflake className="w-3 h-3" />
                            <span>Cool Storage</span>
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-slate-900 text-base mt-2">{c.name}</h3>
                      <p className="text-xs text-slate-500 flex items-center mt-1">
                        <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        {c.district}, Punjab
                      </p>
                    </div>
                  </div>

                  <div className="my-4 py-3 border-y border-slate-100 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400 text-[11px] block">Live Queue</span>
                      <span className="font-bold text-slate-800">{c.queueLength || 0} In Queue</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px] block">Est. Wait</span>
                      <span className="font-bold text-amber-700">~{c.estimatedWaitMinutes || 0} mins</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px] block">Daily Capacity</span>
                      <span className="font-bold text-slate-800">{c.dailyCapacityQuintals} Qtl</span>
                    </div>
                    <div>
                      <span className="text-slate-400 text-[11px] block">Open Slots</span>
                      <span className="font-bold text-emerald-700">{c.openSlotsCount || 0} Available</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/map?centreId=${c._id}`}
                      className="text-center py-2 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold text-xs rounded-xl border border-sky-200 flex items-center justify-center space-x-1 transition"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Show on Map</span>
                    </Link>
                    <a
                      href={getGoogleMapsDirectionsUrl(c.coordinates?.lat, c.coordinates?.lng)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-center py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl flex items-center justify-center space-x-1 transition"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>Google Maps</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {c.facilityType !== 'COOL_STORAGE' && (
                    <Link
                      to={`/book-slot?centreId=${c._id}`}
                      className="w-full block text-center py-2 bg-slate-50 hover:bg-emerald-50 text-emerald-800 hover:text-emerald-900 font-semibold text-xs rounded-xl border border-slate-200 transition"
                    >
                      Select & Reserve Slot
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
