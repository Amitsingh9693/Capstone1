import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Badge } from '../../components/common/Badge';
import { JFormReceipt } from '../../components/common/JFormReceipt';
import { 
  Scale, 
  CheckCircle2, 
  Clock, 
  Search, 
  ArrowRight, 
  FileCheck, 
  Truck, 
  DollarSign, 
  Printer,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

export const OfficerDashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState('checkin'); // 'checkin', 'weighbridge', 'payments'
  const [centre, setCentre] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [activeReceipt, setActiveReceipt] = useState(null);
  
  // Weighbridge & Quality Testing Form State
  const [grossWeight, setGrossWeight] = useState(6500);
  const [tareWeight, setTareWeight] = useState(2500);
  const [moisture, setMoisture] = useState(11.2);
  const [foreignMatter, setForeignMatter] = useState(0.5);
  const [qualityGrade, setQualityGrade] = useState('GRADE_A');
  const [deductionKg, setDeductionKg] = useState(0);
  const [deductionReason, setDeductionReason] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    try {
      const centreId = user?.assignedCentreId?._id || user?.assignedCentreId || '64f000000000000000000002';
      const [resCentres, resBookings, resPayments] = await Promise.all([
        api.get('/centres'),
        api.get('/bookings'),
        api.get('/payments')
      ]);

      const myCentre = resCentres.data.data?.find(c => c._id === centreId) || resCentres.data.data?.[0];
      setCentre(myCentre);
      setBookings(resBookings.data.data || []);
      setPayments(resPayments.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Handle Gate Check-In
  const handleCheckIn = async (bookingId) => {
    try {
      await api.post(`/officer/bookings/${bookingId}/check-in`);
      setMsg('Farmer verified and marked as CHECKED-IN at Mandi Gate.');
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle Start Service (Call to Weighbridge)
  const handleStartService = async (booking) => {
    try {
      await api.post(`/officer/bookings/${booking._id}/start-service`);
      setSelectedBooking(booking);
      setActiveTab('weighbridge');
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle Procurement Finalization & J-Form Issuance
  const handleFinalize = async (e) => {
    e.preventDefault();
    if (!selectedBooking) return;

    setSubmitting(true);
    try {
      const res = await api.post(`/officer/bookings/${selectedBooking._id}/finalize`, {
        grossWeightKg: Number(grossWeight),
        tareWeightKg: Number(tareWeight),
        moistureContentPercent: Number(moisture),
        foreignMatterPercent: Number(foreignMatter),
        qualityGrade,
        deductionKg: Number(deductionKg),
        deductionReason: deductionKg > 0 ? deductionReason : undefined
      });

      setMsg('Procurement certified! J-Form issued and payment queued.');
      setSelectedBooking(null);
      await loadData();
      
      // Auto open issued J-form for inspection
      setActiveReceipt(res.data.data.procurementRecord);
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Handle DBT Payment Disbursement
  const handleProcessPayment = async (paymentId) => {
    try {
      await api.post(`/officer/payments/${paymentId}/process`);
      setMsg('Payment successfully disbursed via PFMS / DBT network!');
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  // Computations for active weighment form
  const netWeightKg = Math.max(0, Number(grossWeight) - Number(tareWeight));
  const acceptedKg = Math.max(0, netWeightKg - Number(deductionKg));
  const acceptedQuintals = Math.round((acceptedKg / 100) * 100) / 100;
  const mspRate = selectedBooking?.cropRegistrationId?.cropId?.mspPerQuintal || 2275;
  const totalAmount = Math.round(acceptedQuintals * mspRate);

  const bookedList = bookings.filter(b => b.status === 'BOOKED');
  const checkedInList = bookings.filter(b => b.status === 'CHECKED_IN');
  const inServiceList = bookings.filter(b => b.status === 'IN_SERVICE');
  const completedList = bookings.filter(b => b.status === 'COMPLETED');

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Officer Mandi Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-extrabold text-slate-900">{centre?.name || 'Khanna Central Grain Mandi'}</h1>
            <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 text-xs font-bold rounded-full border border-amber-300">
              Officer Inspection Terminal
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Officer In-Charge: <strong>{user?.name}</strong> • Active Weighbridges: <strong>{centre?.activeWeighbridges || 3}</strong> • Daily Capacity: <strong>{centre?.dailyCapacityQuintals || 3500} Qtl</strong>
          </p>
        </div>

        {/* Quick Tabs */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
          <button
            onClick={() => setActiveTab('checkin')}
            className={`px-3 py-2 rounded-lg transition ${activeTab === 'checkin' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Gate Check-In ({bookedList.length})
          </button>
          <button
            onClick={() => setActiveTab('weighbridge')}
            className={`px-3 py-2 rounded-lg transition ${activeTab === 'weighbridge' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            Weighbridge & Quality ({checkedInList.length + inServiceList.length})
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-2 rounded-lg transition ${activeTab === 'payments' ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
          >
            DBT Disbursement
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex justify-between items-center">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="font-bold">✕</button>
        </div>
      )}

      {/* TAB 1: Gate Arrival Check-In Desk */}
      {activeTab === 'checkin' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center">
                <Truck className="w-5 h-5 mr-2 text-emerald-700" />
                Gate Arrival Verification (ਆਮਦ ਦਰਜ ਕਰੋ)
              </h2>
              <p className="text-xs text-slate-500">Verify arriving tractor trolley and record entry into queue</p>
            </div>
            
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search token # or phone..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 uppercase font-semibold">
                <tr>
                  <th className="p-3">Token #</th>
                  <th className="p-3">Farmer Name</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Commodity</th>
                  <th className="p-3">Vehicle Particulars</th>
                  <th className="p-3">Slot Window</th>
                  <th className="p-3 text-right">Gate Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bookedList.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="p-8 text-center text-slate-400">
                      No pending slot arrivals for today.
                    </td>
                  </tr>
                ) : (
                  bookedList.map((b) => (
                    <tr key={b._id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-mono font-bold text-amber-700 text-sm">{b.tokenNumber}</td>
                      <td className="p-3 font-bold text-slate-900">{b.farmerId?.name}</td>
                      <td className="p-3 text-slate-600">{b.farmerId?.phone}</td>
                      <td className="p-3 font-medium text-slate-700">{b.cropRegistrationId?.cropId?.name || 'Wheat'}</td>
                      <td className="p-3">{b.vehicleNumber} ({b.vehicleType})</td>
                      <td className="p-3 text-emerald-800 font-semibold">{b.slotId?.startTime} - {b.slotId?.endTime}</td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => handleCheckIn(b._id)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-sm transition"
                        >
                          Verify & Check-In
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Weighbridge & Quality Testing Form */}
      {activeTab === 'weighbridge' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Waiting Queue List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100 flex items-center justify-between">
              <span>Checked-In Queue (ਕਤਾਰ ਵਿੱਚ ਹਾਜ਼ਰ)</span>
              <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                {checkedInList.length + inServiceList.length} Active
              </span>
            </h2>

            <div className="space-y-3">
              {/* In-Service items first */}
              {inServiceList.map((b) => (
                <div
                  key={b._id}
                  onClick={() => setSelectedBooking(b)}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition ${
                    selectedBooking?._id === b._id ? 'border-purple-600 bg-purple-50/50' : 'border-purple-300 bg-purple-50/20'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono font-black text-purple-800 text-base">{b.tokenNumber}</span>
                    <Badge status="IN_SERVICE" />
                  </div>
                  <p className="font-bold text-slate-900 text-xs mt-1">{b.farmerId?.name}</p>
                  <p className="text-[11px] text-slate-500 font-mono">{b.vehicleNumber} • Weighbridge Testing</p>
                </div>
              ))}

              {/* Checked-In Waiting List */}
              {checkedInList.map((b) => (
                <div
                  key={b._id}
                  onClick={() => setSelectedBooking(b)}
                  className={`p-3.5 rounded-xl border-2 cursor-pointer transition ${
                    selectedBooking?._id === b._id ? 'border-emerald-600 bg-emerald-50/50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono font-bold text-amber-700 text-base">{b.tokenNumber}</span>
                    <Badge status="CHECKED_IN" />
                  </div>
                  <p className="font-bold text-slate-900 text-xs mt-1">{b.farmerId?.name}</p>
                  <p className="text-[11px] text-slate-500">{b.vehicleNumber} ({b.vehicleType})</p>
                  
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartService(b);
                    }}
                    className="mt-2 w-full py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg transition"
                  >
                    Call to Weighbridge (Start Service)
                  </button>
                </div>
              ))}

              {checkedInList.length === 0 && inServiceList.length === 0 && (
                <p className="text-xs text-slate-400 py-6 text-center">No farmers currently waiting in queue.</p>
              )}
            </div>
          </div>

          {/* Weighment & Quality Entry Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100 flex items-center">
              <Scale className="w-5 h-5 mr-2 text-emerald-700" />
              Digital Weighment & Quality Grading Station
            </h2>

            {selectedBooking ? (
              <form onSubmit={handleFinalize} className="space-y-4">
                
                {/* Selected Farmer Info Banner */}
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Farmer Particulars</span>
                    <strong className="text-slate-900 text-sm">{selectedBooking.farmerId?.name}</strong>
                    <p className="text-slate-500 font-mono">Token: {selectedBooking.tokenNumber}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Commodity</span>
                    <strong className="text-emerald-800 text-sm">{selectedBooking.cropRegistrationId?.cropId?.name || 'Wheat'}</strong>
                    <p className="text-slate-500 font-mono">MSP: ₹{mspRate}/quintal</p>
                  </div>
                </div>

                {/* Weight Inputs */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Gross Wt (kg)
                    </label>
                    <input
                      type="number"
                      required
                      value={grossWeight}
                      onChange={(e) => setGrossWeight(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Tare Wt (kg)
                    </label>
                    <input
                      type="number"
                      required
                      value={tareWeight}
                      onChange={(e) => setTareWeight(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Net Wt (kg)
                    </label>
                    <div className="p-2.5 bg-slate-100 border border-slate-300 rounded-xl text-sm font-mono font-bold text-emerald-800">
                      {netWeightKg.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Quality Norms */}
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Moisture (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={moisture}
                      onChange={(e) => setMoisture(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Foreign Matter (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={foreignMatter}
                      onChange={(e) => setForeignMatter(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Grade
                    </label>
                    <select
                      value={qualityGrade}
                      onChange={(e) => setQualityGrade(e.target.value)}
                      className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-bold focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    >
                      <option value="GRADE_A">Grade A (Prime)</option>
                      <option value="FAQ">FAQ (Standard)</option>
                      <option value="UNDER_SIZED">Under Sized</option>
                      <option value="REJECTED">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Deduction Fields */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Deduction (kg)
                    </label>
                    <input
                      type="number"
                      value={deductionKg}
                      onChange={(e) => setDeductionKg(e.target.value)}
                      placeholder="0"
                      className="w-full p-2 border border-slate-300 rounded-xl text-xs font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Deduction Reason
                    </label>
                    <input
                      type="text"
                      value={deductionReason}
                      onChange={(e) => setDeductionReason(e.target.value)}
                      placeholder="e.g. Moisture > 12.0%"
                      className="w-full p-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Real-time Calculation Summary Card */}
                <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex justify-between items-center text-xs">
                  <div>
                    <span className="text-slate-500 block">Accepted Quantity:</span>
                    <strong className="text-emerald-800 text-base font-mono">{acceptedQuintals} Quintals</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-500 block">Total Net Payout:</span>
                    <strong className="text-xl font-extrabold text-emerald-900">₹{totalAmount.toLocaleString('en-IN')}</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50 flex items-center justify-center space-x-2"
                >
                  <FileCheck className="w-4 h-4" />
                  <span>{submitting ? 'Certifying Weighment...' : 'Finalize & Issue Official Form-J'}</span>
                </button>
              </form>
            ) : (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <Scale className="w-10 h-10 mx-auto text-slate-300" />
                <p className="text-xs">Select a checked-in farmer from the left queue to begin weighbridge testing.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 3: DBT Payment Disbursement */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center">
                <DollarSign className="w-5 h-5 mr-2 text-blue-700" />
                Public Financial Management System (PFMS / DBT) Disbursement
              </h2>
              <p className="text-xs text-slate-500">Approve and credit procurement payments directly into verified bank accounts</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              Direct Benefit Transfer Active
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 uppercase font-semibold">
                <tr>
                  <th className="p-3">Farmer Name</th>
                  <th className="p-3">Bank Particulars</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">DBT Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="p-8 text-center text-slate-400">
                      No payment records found.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50 transition">
                      <td className="p-3 font-bold text-slate-900">{p.farmerId?.name}</td>
                      <td className="p-3 text-slate-600">
                        {p.bankName} • {p.bankAccountRef}
                      </td>
                      <td className="p-3 font-mono text-slate-500">{p.reference}</td>
                      <td className="p-3 font-bold text-emerald-800 text-sm">₹{p.amount?.toLocaleString('en-IN')}</td>
                      <td className="p-3">
                        <Badge status={p.status} />
                      </td>
                      <td className="p-3 text-right">
                        {p.status === 'PENDING' ? (
                          <button
                            onClick={() => handleProcessPayment(p._id)}
                            className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg shadow-sm transition"
                          >
                            Disburse DBT
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-semibold font-mono text-[11px]">Transferred</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable J-Form Modal */}
      {activeReceipt && (
        <JFormReceipt record={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}

    </div>
  );
};

export default OfficerDashboard;
