import React from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';

export default function BusinessLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const isSurveyRoute = location.pathname.includes('/survey/') || location.pathname.includes('/poll/');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white relative overflow-x-hidden business-layout">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-800/30 via-gray-800/30 to-zinc-800/30 animate-pulse pointer-events-none"></div>
      <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22ffffff%22%20fill-opacity%3D%220.03%22%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2230%22%20r%3D%221%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-40 pointer-events-none"></div>
      
      {/* Header */}
      <div className={`sticky top-0 z-50 bg-gray-900/95 backdrop-blur-xl border-b border-gray-700/50 ${isSurveyRoute ? 'hidden md:block' : ''}`}>
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/', { replace: true })}
                className="flex items-center space-x-2 text-white hover:text-gray-300 transition-colors"
              >
                <div className="w-6 h-6 bg-gradient-to-br from-emerald-500/20 via-emerald-600/15 to-green-500/20 rounded-lg flex items-center justify-center shadow-xl ring-2 ring-white/10 backdrop-blur-sm overflow-hidden flex-shrink-0">
                  <span className="relative z-10 text-white/80 text-xs font-bold">Q</span>
                </div>
                <span className="font-semibold">Quest Business</span>
              </button>
              
              {!isSurveyRoute && (
                <>
                  <div className="h-6 w-px bg-gray-700"></div>
                  <div className="flex items-center space-x-3">
                    {/* Logo firmy */}
                    <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                      <span className="text-white font-bold text-sm">T</span>
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-white">TechCorp Analytics</span>
                        <span className="px-2 py-0.5 bg-green-500/20 text-green-400 text-xs font-semibold rounded-full border border-green-500/30">
                          Licencja aktywna
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">Panel klienta</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6 min-h-[calc(100vh-80px)]">
        <Outlet />
      </div>
    </div>
  );
}

