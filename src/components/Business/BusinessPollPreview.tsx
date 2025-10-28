import React, { useState } from 'react';
import { motion } from 'framer-motion';
import ShareModal from './ShareModal';

interface BusinessPollPreviewProps {
  poll: {
    id: string;
    question: string;
    options: string[];
    category: string;
    eventType: string;
    createdAt: Date;
    responses: number;
    companyId: string;
    votes?: { [key: string]: number };
  };
  onClose: () => void;
  onDelete?: (id: string) => void;
}

export default function BusinessPollPreview({ poll, onClose, onDelete }: BusinessPollPreviewProps) {
  const [showShareModal, setShowShareModal] = useState(false);

  const getVotePercentage = (option: string) => {
    if (!poll.votes || poll.responses === 0) return 0;
    const votes = poll.votes[option] || 0;
    return Math.round((votes / poll.responses) * 100);
  };

  const exportToExcel = () => {
    if (poll.responses === 0) {
      alert('Brak danych do eksportu');
      return;
    }

    // Przygotuj dane
    const rows: string[][] = [];
    
    // Nagłówki
    rows.push(['Opcja', 'Głosy', 'Procent']);
    
    // Dane
    poll.options.forEach(option => {
      const votes = poll.votes?.[option] || 0;
      const percentage = poll.responses > 0 ? Math.round((votes / poll.responses) * 100) : 0;
      rows.push([option, votes.toString(), `${percentage}%`]);
    });
    
    // Konwertuj do CSV
    const csv = rows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `wyniki-${poll.question.substring(0, 30)}-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    alert('Funkcjonalność eksportu do PDF będzie dostępna wkrótce. Użyj eksportu do Excel lub drukuj stronę.');
  };
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="w-full max-w-lg bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-xl shadow-2xl shadow-purple-500/20 max-h-[85vh] flex flex-col relative overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-gray-700/30 flex-shrink-0">
          <h2 className="text-base font-bold text-white">Podgląd pytania firmowego</h2>
          <div className="flex items-center space-x-2">
            {poll.responses > 0 && (
              <>
                <button
                  onClick={exportToExcel}
                  className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 text-xs flex items-center space-x-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Excel</span>
                </button>
                <button
                  onClick={exportToPDF}
                  className="px-3 py-1.5 bg-gray-700/50 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 text-xs flex items-center space-x-1"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  <span>PDF</span>
                </button>
              </>
            )}
            <button
              onClick={() => setShowShareModal(true)}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors duration-200 text-xs"
            >
              Udostępnij
            </button>
            {onDelete && (
              <button
                onClick={() => onDelete(poll.id)}
                className="px-3 py-1.5 bg-red-600/80 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 text-xs"
              >
                Usuń
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-4">
            {/* Question */}
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
              <h3 className="text-lg font-semibold text-white mb-3">{poll.question}</h3>
              
              <div className="space-y-3">
                {poll.options.map((option, index) => {
                  const percentage = getVotePercentage(option);
                  const votes = poll.votes?.[option] || 0;
                  
                  return (
                    <div key={index} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-300">{option}</span>
                        <span className="text-sm text-gray-400">{votes} głosów ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-gray-700 rounded-full h-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Metadata */}
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
              <h4 className="text-md font-semibold text-white mb-3">Informacje</h4>
              
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Typ eventu:</span>
                  <span className="text-white">{poll.eventType}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Kategoria:</span>
                  <span className="text-white">{poll.category}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Odpowiedzi:</span>
                  <span className="text-white">{poll.responses}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Utworzono:</span>
                  <span className="text-white">{poll.createdAt.toLocaleDateString('pl-PL')}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
              <h4 className="text-md font-semibold text-white mb-3">Akcje</h4>
              
              <div className="flex space-x-3">
                <button 
                  onClick={() => setShowShareModal(true)}
                  className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 text-sm"
                >
                  Udostępnij ankietę
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Share Modal */}
      {showShareModal && (
        <ShareModal
          type="poll"
          id={poll.id}
          title={poll.question}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </motion.div>
  );
}
