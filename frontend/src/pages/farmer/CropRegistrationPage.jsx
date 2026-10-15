import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Wheat, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';

export const CropRegistrationPage = () => {
  const navigate = useNavigate();
  const [crops, setCrops] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [cropId, setCropId] = useState('');
  const [season, setSeason] = useState('RABI');
  const [year, setYear] = useState(2026);
  const [areaAcres, setAreaAcres] = useState('4.5');
  const [expectedQuantityQuintals, setExpectedQuantityQuintals] = useState('90');
  const [khasraNumber, setKhasraNumber] = useState('KH-89/12//4');
  
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadData = async () => {
    try {
      const [resCrops, resRegs] = await Promise.all([
        api.get('/crops'),
        api.get('/crop-registrations')
      ]);
      const c = resCrops.data.data || [];
      setCrops(c);
      if (c.length > 0) setCropId(c[0]._id);
      setRegistrations(resRegs.data.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    try {
      await api.post('/crop-registrations', {
        cropId,
        season,
        year: Number(year),
        areaAcres: Number(areaAcres),
        expectedQuantityQuintals: Number(expectedQuantityQuintals),
        khasraNumber
      });
      setSuccessMsg('Crop registration submitted and verified successfully!');
      await loadData();
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Farmer Crop & Harvest Registration</h1>
        <p className="text-xs text-slate-500 mt-1">
          Government of Punjab APMC Verification System (ਈ-ਗਿਰਦਾਵਰੀ / ਖਸਰਾ ਵੇਰਵਾ)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Registration Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center">
            <Wheat className="w-4 h-4 mr-2 text-emerald-700" />
            Submit Harvest Particulars
          </h2>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Commodity / Crop (ਫ਼ਸਲ)
              </label>
              <select
                value={cropId}
                onChange={(e) => setCropId(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              >
                {crops.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} (MSP: ₹{c.mspPerQuintal}/qtl)
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Season
                </label>
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                >
                  <option value="RABI">RABI (ਹਾੜ੍ਹੀ 2026)</option>
                  <option value="KHARIF">KHARIF (ਸਾਉਣੀ 2026)</option>
                  <option value="ZAID">ZAID (ਜ਼ਾਇਦ 2026)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Procurement Year
                </label>
                <input
                  type="number"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Sown Area (Acres)
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={areaAcres}
                  onChange={(e) => setAreaAcres(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Expected Yield (Quintals)
                </label>
                <input
                  type="number"
                  required
                  value={expectedQuantityQuintals}
                  onChange={(e) => setExpectedQuantityQuintals(e.target.value)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-medium focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Land Khasra / Murabba Number (ਖਸਰਾ ਨੰਬਰ)
              </label>
              <input
                type="text"
                required
                value={khasraNumber}
                onChange={(e) => setKhasraNumber(e.target.value)}
                placeholder="e.g. KH-89/12//4"
                className="w-full p-2.5 border border-slate-300 rounded-xl text-xs font-mono uppercase focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
            >
              {submitting ? 'Registering Harvest...' : 'Submit Crop Registration (ਰਜਿਸਟਰ ਕਰੋ)'}
            </button>
          </form>
        </div>

        {/* Existing Registrations */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 pb-2 border-b border-slate-100">
              Verified Registered Crops
            </h2>

            {registrations.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No registrations found.</p>
            ) : (
              <div className="space-y-3">
                {registrations.map((r) => (
                  <div key={r._id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                    <div className="flex justify-between items-start">
                      <span className="font-bold text-slate-900">{r.cropId?.name}</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded text-[10px]">
                        VERIFIED
                      </span>
                    </div>
                    <div className="mt-2 text-slate-500 space-y-0.5">
                      <p>Khasra: <span className="font-mono text-slate-800">{r.khasraNumber}</span></p>
                      <p>Acreage: <strong>{r.areaAcres} Acres</strong> • Yield: <strong>{r.expectedQuantityQuintals} Qtl</strong></p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default CropRegistrationPage;
