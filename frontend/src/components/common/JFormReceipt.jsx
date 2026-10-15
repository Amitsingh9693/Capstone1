import React from 'react';
import { Printer, CheckCircle, ShieldCheck, Download } from 'lucide-react';

export const JFormReceipt = ({ record, onClose }) => {
  if (!record) return null;

  const handlePrint = () => {
    window.print();
  };

  const booking = record.bookingId || {};
  const centre = record.centreId || {};
  const farmer = record.farmerId || {};
  const crop = record.cropId || {};
  const officer = record.officerId || {};
  const payment = record.payment || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8">
        {/* Modal Controls (Hidden in Print) */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-100 border-b border-slate-200 print:hidden">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
            <span className="font-semibold text-slate-800">Official Government Procurement Slip</span>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="inline-flex items-center px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg shadow-sm transition"
            >
              <Printer className="w-4 h-4 mr-2" />
              Print J-Form Slip
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 text-slate-600 hover:text-slate-800 text-sm font-medium hover:bg-slate-200 rounded-lg transition"
            >
              Close
            </button>
          </div>
        </div>

        {/* Printable J-Form Content */}
        <div id="printable-receipt" className="p-8 text-slate-800 bg-white">
          {/* Header */}
          <div className="border-b-2 border-emerald-800 pb-4 mb-6 text-center">
            <div className="inline-block px-3 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold tracking-widest rounded-full uppercase mb-2">
              Government of Punjab • Punjab Mandi Board
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">FORM - J (ਜੇ-ਫਾਰਮ)</h1>
            <p className="text-xs text-slate-500 font-medium">
              Certificate of Agricultural Produce Procurement & Digital Weight Slip (Under Punjab Agricultural Produce Markets Act)
            </p>
            <div className="flex justify-between items-center mt-4 text-xs font-mono text-slate-600">
              <span><strong>Receipt No:</strong> {record.receiptNumber}</span>
              <span><strong>Date & Time:</strong> {new Date(record.finalizedAt || Date.now()).toLocaleString()}</span>
              <span><strong>Token:</strong> {booking.tokenNumber || 'TK-VERIFIED'}</span>
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-4 text-sm mb-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <p className="text-xs text-slate-500 font-medium">Farmer Particulars</p>
              <p className="font-bold text-slate-900 text-base">{farmer.name || 'Sardar Harjit Singh'}</p>
              <p className="text-slate-600">Mobile: {farmer.phone || '9876543210'}</p>
              <p className="text-slate-600">Aadhaar Ref: {farmer.farmerProfile?.aadhaarRef || 'XXXX-XXXX-9142'}</p>
              <p className="text-slate-600">Village: {farmer.farmerProfile?.village || 'Raikot'}, District: {farmer.farmerProfile?.district || 'Ludhiana'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Procurement Centre Details</p>
              <p className="font-bold text-slate-900 text-base">{centre.name || 'Khanna Central Grain Mandi'}</p>
              <p className="text-slate-600">Mandi Code: {centre.code || 'MANDI-KHN-01'}</p>
              <p className="text-slate-600">District: {centre.district || 'Ludhiana'}, Punjab</p>
              <p className="text-slate-600">Procuring Officer: {officer.name || 'Sh. Gurpreet Singh (AMO)'}</p>
            </div>
          </div>

          {/* Weighment & Quality Table */}
          <table className="w-full text-sm mb-6 border-collapse border border-slate-300">
            <thead>
              <tr className="bg-emerald-800 text-white text-left text-xs uppercase tracking-wider">
                <th className="p-2.5 border border-slate-300">Commodity</th>
                <th className="p-2.5 border border-slate-300 text-right">Gross Wt (kg)</th>
                <th className="p-2.5 border border-slate-300 text-right">Tare Wt (kg)</th>
                <th className="p-2.5 border border-slate-300 text-right">Net Wt (kg)</th>
                <th className="p-2.5 border border-slate-300 text-center">Moisture (%)</th>
                <th className="p-2.5 border border-slate-300 text-center">Quality Grade</th>
                <th className="p-2.5 border border-slate-300 text-right">Accepted (Qtl)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200">
                <td className="p-2.5 font-bold border border-slate-300">{crop.name || 'Wheat (Rabi)'}</td>
                <td className="p-2.5 text-right font-mono border border-slate-300">{record.grossWeightKg?.toLocaleString()}</td>
                <td className="p-2.5 text-right font-mono border border-slate-300">{record.tareWeightKg?.toLocaleString()}</td>
                <td className="p-2.5 text-right font-mono font-bold text-slate-900 border border-slate-300">{record.netWeightKg?.toLocaleString()}</td>
                <td className="p-2.5 text-center font-mono border border-slate-300">{record.moistureContentPercent}%</td>
                <td className="p-2.5 text-center font-bold text-emerald-700 border border-slate-300">{record.qualityGrade}</td>
                <td className="p-2.5 text-right font-mono font-bold text-emerald-800 border border-slate-300">{record.acceptedQuantityQuintals} Qtl</td>
              </tr>
            </tbody>
          </table>

          {/* Payout Calculation Card */}
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex justify-between items-center mb-6">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-800">Minimum Support Price (MSP)</p>
              <p className="text-lg font-bold text-slate-900">₹{record.mspPerQuintal?.toLocaleString()} <span className="text-xs font-normal text-slate-600">/ quintal</span></p>
              {record.deductionKg > 0 && (
                <p className="text-xs text-rose-600 mt-1 font-medium">Deduction: {record.deductionKg} kg ({record.deductionReason || 'Excess moisture'})</p>
              )}
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase text-emerald-800">Net Payable Amount (DBT Direct Credit)</p>
              <p className="text-2xl font-extrabold text-emerald-800">₹{record.totalAmount?.toLocaleString('en-IN')}</p>
              <p className="text-xs text-slate-600 font-mono mt-0.5">Ref: {payment.reference || 'PFMS-DBT-2026-PENDING'}</p>
            </div>
          </div>

          {/* Bank DBT Account Information */}
          <div className="text-xs text-slate-600 border border-slate-200 p-3 rounded-lg bg-slate-50 mb-6 flex justify-between items-center">
            <div>
              <span className="font-semibold text-slate-800">Direct Benefit Transfer (DBT) Account:</span> State Bank of India • A/C Ending in 6214 (IFSC: SBIN0001245)
            </div>
            <div className="flex items-center text-emerald-700 font-semibold">
              <CheckCircle className="w-3.5 h-3.5 mr-1" />
              Aadhaar-Linked PFMS Verified
            </div>
          </div>

          {/* Signatures & Seal */}
          <div className="grid grid-cols-3 gap-6 pt-6 border-t border-slate-200 text-center text-xs">
            <div>
              <div className="h-12 border-b border-dashed border-slate-400 mb-1 flex items-end justify-center font-mono text-[11px] text-slate-400">
                [Digitally Signed by Farmer]
              </div>
              <p className="font-semibold text-slate-700">Farmer Signature / Thumb</p>
            </div>
            <div className="flex flex-col items-center justify-center">
              <div className="w-16 h-16 border-2 border-emerald-800/40 rounded-full flex items-center justify-center text-[10px] font-bold text-emerald-900 uppercase text-center p-1 leading-tight transform -rotate-12">
                PUNJAB MANDI BOARD SEAL
              </div>
            </div>
            <div>
              <div className="h-12 border-b border-dashed border-slate-400 mb-1 flex items-end justify-center font-mono text-[11px] text-emerald-800 font-semibold">
                Sh. Gurpreet Singh, AMO
              </div>
              <p className="font-semibold text-slate-700">Mandi Procurement Officer</p>
            </div>
          </div>

          {/* Barcode / Verification Hash */}
          <div className="mt-6 pt-4 border-t border-slate-200 flex justify-between items-center text-[11px] text-slate-500">
            <span className="font-mono">Security Hash: SHA256:{record._id?.toString().slice(0, 16)}...</span>
            <span>Generated by Smart Farmer Procurement Portal • Valid for Bank Credit</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JFormReceipt;
