import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

const badgeStyles = {
  BOOKED: 'bg-blue-50 text-blue-700 border-blue-200',
  CHECKED_IN: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_SERVICE: 'bg-purple-50 text-purple-700 border-purple-200 animate-pulse',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
  NO_SHOW: 'bg-slate-100 text-slate-600 border-slate-200',

  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PROCESSED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NOT_INITIATED: 'bg-slate-100 text-slate-600 border-slate-200',

  GRADE_A: 'bg-emerald-50 text-emerald-800 border-emerald-300',
  FAQ: 'bg-blue-50 text-blue-800 border-blue-300',
  REJECTED: 'bg-rose-50 text-rose-800 border-rose-300'
};

export const Badge = ({ status, className = '' }) => {
  const { t } = useLanguage();
  const style = badgeStyles[status] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${style} ${className}`}>
      <span className="w-1.5 h-1.5 mr-1.5 rounded-full bg-current opacity-70"></span>
      {t(status) || status}
    </span>
  );
};

export default Badge;
