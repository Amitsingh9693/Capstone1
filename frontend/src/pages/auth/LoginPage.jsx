import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Wheat, Lock, Phone, UserCheck, ShieldCheck, ArrowRight } from 'lucide-react';

export const LoginPage = () => {
  const { login, quickLogin } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const loggedUser = await login(phone, password);
      if (loggedUser.role === 'OFFICER') {
        navigate('/officer');
      } else if (loggedUser.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/farmer');
      }
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuick = async (demoPhone) => {
    setError('');
    setLoading(true);
    try {
      const loggedUser = await quickLogin(demoPhone);
      if (loggedUser.role === 'OFFICER') {
        navigate('/officer');
      } else if (loggedUser.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/farmer');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-600 to-emerald-800 flex items-center justify-center text-white shadow-lg mx-auto mb-3">
          <Wheat className="w-9 h-9 text-amber-300" />
        </div>
        <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          KisanSetu Procurement Portal
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          Government of Punjab • Department of Food & Civil Supplies
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-xl rounded-2xl border border-slate-200">
          
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Registered Mobile Number (ਮੋਬਾਈਲ ਨੰਬਰ)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Password (ਪਾਸਵਰਡ)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm rounded-xl shadow-md transition disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In (ਲਾਗ ਇਨ)'}
            </button>
          </form>

          {/* Quick Demo Accounts Banner for Viva & Testing */}
          <div className="mt-6 pt-6 border-t border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase text-slate-700 flex items-center">
                <UserCheck className="w-3.5 h-3.5 mr-1 text-emerald-700" />
                Examiner / Viva Quick Demo Login
              </span>
              <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded font-mono font-semibold">
                1-Click
              </span>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleQuick('9876543210')}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl transition flex justify-between items-center text-xs"
              >
                <div>
                  <p className="font-bold text-slate-800">Sardar Harjit Singh (Farmer)</p>
                  <p className="text-[11px] text-slate-500">Active Token TK-002 • Waiting in Queue</p>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>

              <button
                type="button"
                onClick={() => handleQuick('9876500001')}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl transition flex justify-between items-center text-xs"
              >
                <div>
                  <p className="font-bold text-slate-800">Sh. Gurpreet Singh (Mandi Officer)</p>
                  <p className="text-[11px] text-slate-500">Khanna Mandi • Gate Check-In & Weighbridge</p>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>

              <button
                type="button"
                onClick={() => handleQuick('9999900000')}
                className="w-full text-left p-2.5 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 rounded-xl transition flex justify-between items-center text-xs"
              >
                <div>
                  <p className="font-bold text-slate-800">Dr. Manmohan Singh (State Admin)</p>
                  <p className="text-[11px] text-slate-500">State Agricultural Director • Analytics & Audit</p>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-700" />
              </button>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-center space-x-1 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Secured with JWT, Argon2id & RBAC Authorization</span>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
