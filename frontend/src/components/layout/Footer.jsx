import React from 'react';
import { ShieldCheck, Phone, HelpCircle, ExternalLink } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

export const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          
          <div className="md:col-span-2">
            <div className="flex items-center space-x-2 text-white font-bold text-lg mb-2">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
              <span>Smart Farmer Procurement Management System</span>
            </div>
            <p className="text-xs text-slate-400 max-w-md leading-relaxed">
              An AI-assisted, capacity-regulated digital mandi procurement platform engineered for transparent slot reservations, real-time weighbridge queue optimization, and direct benefit transfer (DBT) tracking.
            </p>
            <div className="mt-4 flex items-center space-x-2 text-xs text-emerald-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>All 3 Mandis Operational • Punjab APMC Network Verified</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Farmer Helplines</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Kisan Call Centre: <strong>1800-180-1551</strong></span>
              </li>
              <li className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Mandi Board Helpline: <strong>0172-2704192</strong></span>
              </li>
              <li>SMS Notification Service: Active (10-Digit Registered Mobile)</li>
              <li>Operational Hours: 08:00 AM - 06:00 PM</li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200 mb-3">Official Portals</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <a href="https://enam.gov.in" target="_blank" rel="noreferrer" className="hover:text-emerald-400 flex items-center space-x-1">
                  <span>National Agriculture Market (e-NAM)</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              </li>
              <li>
                <a href="https://fci.gov.in" target="_blank" rel="noreferrer" className="hover:text-emerald-400 flex items-center space-x-1">
                  <span>Food Corporation of India (FCI)</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              </li>
              <li>
                <a href="https://pfms.nic.in" target="_blank" rel="noreferrer" className="hover:text-emerald-400 flex items-center space-x-1">
                  <span>Public Financial Management System (PFMS)</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              </li>
              <li>
                <a href="https://punjab.gov.in" target="_blank" rel="noreferrer" className="hover:text-emerald-400 flex items-center space-x-1">
                  <span>Punjab State Agricultural Marketing Board</span>
                  <ExternalLink className="w-3 h-3 ml-1" />
                </a>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500">
          <p>© 2026 Department of Food & Civil Supplies, Govt. of Punjab. All rights reserved.</p>
          <p className="mt-2 sm:mt-0 font-mono text-[11px]">
            Engineered with MERN Stack • Concurrency-Safe Atomic Slot Allocation • AI Decision Support
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
