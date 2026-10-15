import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { Badge } from '../../components/common/Badge';
import { JFormReceipt } from '../../components/common/JFormReceipt';
import { FileText, Printer, ShieldCheck, Download, Search } from 'lucide-react';

export const ProcurementHistoryPage = () => {
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState(null);
  const [search, setSearch] = useState('');

  const loadData = async () => {
    try {
      const [resBookings, resPayments] = await Promise.all([
        api.get('/bookings'),
        api.get('/payments')
      ]);
      setBookings(resBookings.data.data || []);
      setPayments(resPayments.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handlePrintSlip = async (bookingId) => {
    try {
      const res = await api.get(`/procurement-records/${bookingId}`);
      setActiveReceipt(res.data.data);
    } catch (err) {
      alert('J-Form slip is not yet finalized for this booking.');
    }
  };

  const filteredBookings = bookings.filter(b => 
    b.bookingRef?.toLowerCase().includes(search.toLowerCase()) ||
    b.tokenNumber?.toLowerCase().includes(search.toLowerCase()) ||
    b.centreId?.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Procurement Slips & J-Form Archive</h1>
          <p className="text-xs text-slate-500 mt-1">
            Official records of certified weighment, moisture inspection, and payment disbursements
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Token / Ref..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-emerald-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-700 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="p-4">Token #</th>
                <th className="p-4">Booking Ref</th>
                <th className="p-4">Mandi Centre</th>
                <th className="p-4">Commodity</th>
                <th className="p-4">Status</th>
                <th className="p-4">Vehicle</th>
                <th className="p-4">Procurement Date</th>
                <th className="p-4 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-400">
                    No procurement records match your criteria.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-50 transition">
                    <td className="p-4 font-mono font-bold text-amber-700 text-sm">{b.tokenNumber}</td>
                    <td className="p-4 font-mono font-bold text-slate-900">{b.bookingRef}</td>
                    <td className="p-4 font-medium text-slate-800">{b.centreId?.name}</td>
                    <td className="p-4 font-bold text-slate-700">{b.cropRegistrationId?.cropId?.name || 'Wheat'}</td>
                    <td className="p-4">
                      <Badge status={b.status} />
                    </td>
                    <td className="p-4 text-slate-600">{b.vehicleNumber}</td>
                    <td className="p-4 text-slate-500">{new Date(b.createdAt).toLocaleDateString()}</td>
                    <td className="p-4 text-right">
                      {b.status === 'COMPLETED' ? (
                        <button
                          onClick={() => handlePrintSlip(b._id)}
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg shadow-sm flex items-center space-x-1 ml-auto transition"
                        >
                          <Printer className="w-3.5 h-3.5 mr-1" />
                          <span>J-Form</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 italic">Pending Inspection</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {activeReceipt && (
        <JFormReceipt record={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}
    </div>
  );
};

export default ProcurementHistoryPage;
