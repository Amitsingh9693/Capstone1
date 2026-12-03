import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Badge } from '../../components/common/Badge';
import { JFormReceipt } from '../../components/common/JFormReceipt';
import { 
  Wheat, 
  Clock, 
  MapPin, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  CreditCard, 
  FileText, 
  PlusCircle, 
  ArrowRight,
  TrendingUp,
  XCircle,
  Navigation,
  ExternalLink
} from 'lucide-react';
import { getGoogleMapsDirectionsUrl } from '../../utils/locationUtils';

export const FarmerDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [bookings, setBookings] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchData = async () => {
    try {
      const [resBookings, resRegs, resPayments] = await Promise.all([
        api.get('/bookings'),
        api.get('/crop-registrations'),
        api.get('/payments')
      ]);
      setBookings(resBookings.data.data || []);
      setRegistrations(resRegs.data.data || []);
      setPayments(resPayments.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking slot? Your reserved capacity will be returned to the pool.')) return;
    try {
      await api.post(`/bookings/${bookingId}/cancel`, { reason: 'Cancelled by farmer from dashboard' });
      await fetchData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleViewReceipt = async (procurementRecordId) => {
    try {
      const res = await api.get(`/procurement-records/${procurementRecordId}`);
      setActiveReceipt(res.data.data);
    } catch (err) {
      alert('Failed to load J-Form slip.');
    }
  };

  // Find most active booking (BOOKED, CHECKED_IN, IN_SERVICE)
  const activeBooking = bookings.find(b => ['BOOKED', 'CHECKED_IN', 'IN_SERVICE'].includes(b.status));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Farmer Profile Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-extrabold text-slate-900">{user?.name}</h1>
            <span className="px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full border border-emerald-300">
              Verified Farmer
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Farmer ID: <strong className="text-slate-800 font-mono">{user?.farmerProfile?.farmerIdRef || 'PB-LUD-2026-0814'}</strong> • 
            Village: <strong>{user?.farmerProfile?.village || 'Raikot Khurd'}</strong>, District: <strong>{user?.farmerProfile?.district || 'Ludhiana'}</strong> • 
            Landholding: <strong>{user?.farmerProfile?.landHoldingAcres || 8.5} Acres</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/map"
            className="px-4 py-2.5 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold rounded-xl border border-sky-200 flex items-center space-x-1.5 transition"
          >
            <MapPin className="w-4 h-4" />
            <span>Mandi & Cool Storage Map</span>
          </Link>
          <Link
            to="/book-slot"
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm flex items-center space-x-1.5 transition"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Book Mandi Slot</span>
          </Link>
          <Link
            to="/crop-registration"
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl border border-slate-300 transition"
          >
            Register New Crop
          </Link>
        </div>
      </div>

      {/* Active Token / Booking Banner */}
      {activeBooking ? (
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-slate-900 text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-6 -mr-6 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
          
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            
            <div className="lg:col-span-4 text-center lg:text-left border-b lg:border-b-0 lg:border-r border-emerald-700/60 pb-6 lg:pb-0 lg:pr-6">
              <span className="text-xs font-bold uppercase tracking-widest text-emerald-300">Your Active Mandi Token</span>
              <div className="text-5xl font-black font-mono text-amber-400 tracking-tight my-2">
                {activeBooking.tokenNumber}
              </div>
              <div className="flex justify-center lg:justify-start">
                <Badge status={activeBooking.status} className="text-xs" />
              </div>
              <p className="text-xs text-slate-300 mt-2 font-mono">Ref: {activeBooking.bookingRef}</p>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div>
                <span className="text-xs text-emerald-300 font-medium">Procurement Centre:</span>
                <p className="text-base font-bold text-white flex items-center mt-0.5">
                  <MapPin className="w-4 h-4 mr-1 text-amber-400" />
                  {activeBooking.centreId?.name}
                </p>
                <p className="text-xs text-slate-300">{activeBooking.centreId?.address}</p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <a
                    href={getGoogleMapsDirectionsUrl(
                      activeBooking.centreId?.coordinates?.lat,
                      activeBooking.centreId?.coordinates?.lng
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white/15 hover:bg-white/25 text-amber-300 text-[11px] font-bold rounded-lg border border-white/15 transition"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>Directions (Google Maps)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <Link
                    to={`/map?centreId=${activeBooking.centreId?._id}`}
                    className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-emerald-200 text-[11px] font-semibold rounded-lg border border-white/15 transition"
                  >
                    <MapPin className="w-3 h-3" />
                    <span>View on Map</span>
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-2">
                <div>
                  <span className="text-slate-400 block">Scheduled Window</span>
                  <span className="font-bold text-white">{activeBooking.slotId?.startTime} - {activeBooking.slotId?.endTime}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Vehicle Particulars</span>
                  <span className="font-bold text-white">{activeBooking.vehicleNumber} ({activeBooking.vehicleType})</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 bg-white/10 rounded-xl p-4 backdrop-blur-sm border border-white/10 text-center flex flex-col justify-between h-full">
              <div>
                <span className="text-xs text-emerald-200 font-semibold block">AI Waiting Estimate</span>
                <span className="text-2xl font-extrabold text-amber-300 font-mono block mt-1">
                  ~20 mins
                </span>
                <span className="text-[10px] text-slate-300 block mt-0.5">Uncertainty: ±5 mins</span>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
                <Link
                  to="/live-queue"
                  className="w-full block py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs rounded-lg transition"
                >
                  Live Queue Board
                </Link>
                {activeBooking.status === 'BOOKED' && (
                  <button
                    onClick={() => handleCancel(activeBooking._id)}
                    className="w-full text-xs text-rose-300 hover:text-rose-200 font-semibold transition"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">No Active Booking in Queue</h3>
              <p className="text-xs text-slate-600">You are ready to book a procurement slot for your harvested crop.</p>
            </div>
          </div>
          <Link
            to="/book-slot"
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl shadow-sm transition whitespace-nowrap"
          >
            Book Slot Now →
          </Link>
        </div>
      )}

      {/* Grid: Crop Registrations & DBT Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Crop Registrations */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center">
              <Wheat className="w-4 h-4 mr-2 text-emerald-700" />
              Registered Harvests & Eligibility
            </h2>
            <Link to="/crop-registration" className="text-xs text-emerald-700 font-semibold hover:underline">
              + Add Crop
            </Link>
          </div>

          {registrations.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No crops registered yet.</p>
          ) : (
            <div className="space-y-3">
              {registrations.map((r) => (
                <div key={r._id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                  <div>
                    <p className="font-bold text-slate-900 text-sm">{r.cropId?.name}</p>
                    <p className="text-slate-500 mt-0.5">
                      Khasra: <span className="font-mono font-medium">{r.khasraNumber}</span> • Season: {r.season} {r.year}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-800 text-sm">{r.expectedQuantityQuintals} Quintals</p>
                    <span className="text-[10px] text-slate-400">{r.areaAcres} Acres</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* DBT Payment Tracker */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center">
              <CreditCard className="w-4 h-4 mr-2 text-blue-700" />
              Direct Benefit Transfer (DBT) Tracker
            </h2>
            <Link to="/procurement-history" className="text-xs text-blue-700 font-semibold hover:underline">
              View All Slips
            </Link>
          </div>

          {payments.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">No payment records yet.</p>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div key={p._id} className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900 text-sm">₹{p.amount?.toLocaleString('en-IN')}</span>
                      <Badge status={p.status} className="text-[10px]" />
                    </div>
                    <p className="text-slate-500 font-mono mt-0.5 text-[11px]">
                      Ref: {p.reference}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-slate-700">{p.bankName}</p>
                    <span className="text-[10px] text-slate-400">{p.bankAccountRef}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Recent J-Form Procurement Certificates */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center">
              <FileText className="w-4 h-4 mr-2 text-emerald-700" />
              Issued J-Form Procurement Slips (ਜੇ-ਫਾਰਮ ਰਸੀਦਾਂ)
            </h2>
            <p className="text-xs text-slate-500">Official digital weight & price certificates</p>
          </div>
          <Link to="/procurement-history" className="text-xs font-semibold text-emerald-700 hover:underline">
            All Records →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold">
              <tr>
                <th className="p-3 rounded-l-lg">Booking Ref</th>
                <th className="p-3">Mandi / Centre</th>
                <th className="p-3">Status</th>
                <th className="p-3">Vehicle</th>
                <th className="p-3">Created</th>
                <th className="p-3 rounded-r-lg text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-50/80 transition">
                  <td className="p-3 font-mono font-bold text-slate-900">{b.bookingRef}</td>
                  <td className="p-3">{b.centreId?.name}</td>
                  <td className="p-3">
                    <Badge status={b.status} />
                  </td>
                  <td className="p-3 text-slate-600">{b.vehicleNumber}</td>
                  <td className="p-3 text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                  <td className="p-3 text-right">
                    {b.status === 'COMPLETED' ? (
                      <button
                        onClick={() => handleViewReceipt(b._id)}
                        className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded-lg border border-emerald-200 transition"
                      >
                        Print J-Form Slip
                      </button>
                    ) : b.status === 'BOOKED' ? (
                      <button
                        onClick={() => handleCancel(b._id)}
                        className="px-2 py-1 text-rose-600 hover:text-rose-800 font-medium transition"
                      >
                        Cancel
                      </button>
                    ) : (
                      <span className="text-slate-400">In Progress</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable J-Form Modal */}
      {activeReceipt && (
        <JFormReceipt record={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}

    </div>
  );
};

export default FarmerDashboard;
