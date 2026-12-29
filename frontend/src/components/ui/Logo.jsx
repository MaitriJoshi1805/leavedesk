import React from 'react';

export default function Logo({ light = false, collapsed = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-sm shrink-0">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
          <rect x="3" y="5" width="18" height="16" rx="3" stroke="#ffffff" strokeWidth="2" />
          <path d="M3 10h18" stroke="#ffffff" strokeWidth="2" />
          <path d="M8 3v4M16 3v4" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M8.5 15.5l2.2 2.2 4.8-4.8"
            stroke="#C7D2FE"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={`text-base font-bold tracking-tight ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            Leave<span className="text-indigo-500">Desk</span>
          </span>
          <span
            className={`text-[10px] font-medium tracking-wider uppercase mt-0.5 ${
              light ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            HRMS Portal
          </span>
        </div>
      )}
    </div>
  );
}
