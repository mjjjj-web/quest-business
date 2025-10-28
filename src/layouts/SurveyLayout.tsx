import React from 'react';
import { Outlet } from 'react-router-dom';

export default function SurveyLayout() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white">
      <style>{`
        /* Ukryj wszystkie menu w ankietach */
        header.mobile-header,
        nav.bottom-nav,
        [class*="mobile-header"],
        [class*="bottom-nav"] {
          display: none !important;
        }
      `}</style>
      <Outlet />
    </div>
  );
}

