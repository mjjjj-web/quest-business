import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../../firebase';
import ShareModal from './ShareModal';

interface BusinessPollViewProps {
  pollId: string;
}

export default function BusinessPollView({ pollId }: BusinessPollViewProps) {
  const [poll, setPoll] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    const fetchPoll = async () => {
      try {
        const pollDoc = await getDoc(doc(db, 'businessPolls', pollId));
        if (pollDoc.exists()) {
          setPoll({
            id: pollDoc.id,
            ...pollDoc.data(),
            createdAt: pollDoc.data().createdAt?.toDate() || new Date()
          });
        }
      } catch (error) {
        console.error('Błąd podczas pobierania pytania:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPoll();
  }, [pollId]);

  const handleSubmit = async () => {
    if (selectedOption) {
      try {
        // Zapisz głos do Firebase
        const pollRef = doc(db, 'businessPolls', pollId);
        await updateDoc(pollRef, {
          responses: increment(1),
          [`votes.${selectedOption}`]: increment(1)
        });
        
        setSubmitted(true);
      } catch (error) {
        console.error('Błąd podczas zapisywania głosu:', error);
        alert('Wystąpił błąd podczas zapisywania głosu');
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
      </div>
    );
  }

  if (!poll) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Pytanie nie zostało znalezione</h1>
          <p className="text-gray-400">To pytanie może zostać usunięte lub link jest nieprawidłowy.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white">
      <style>{`
        /* Ukryj MobileHeader i BottomNavigation dla pytań */
        header.mobile-header,
        nav.bottom-nav,
        [class*="mobile-header"],
        [class*="bottom-nav"] {
          display: none !important;
        }
        /* Zablokuj scroll na body */
        html, body {
          overflow: hidden;
        }
      `}</style>
      <div className="h-screen overflow-y-auto max-w-2xl mx-auto p-2 md:p-4 pt-2 md:pt-8">
        {/* Header - kompaktowy na mobile */}
        <div className="text-center mb-3 md:mb-8">
          <div className="w-10 h-10 md:w-16 md:h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-2 md:mb-4">
            <svg className="w-5 h-5 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 className="text-lg md:text-2xl font-bold text-white mb-1 md:mb-2">Pytanie firmowe</h1>
          <p className="text-xs md:text-base text-gray-400">{poll.eventType}</p>
        </div>

        {/* Share Button - tylko przed wysłaniem */}
        {!submitted && (
          <div className="text-center mb-3 md:mb-6">
            <button
              onClick={() => setShowShareModal(true)}
              className="px-3 md:px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors duration-200 text-xs md:text-sm flex items-center space-x-2 mx-auto"
            >
              <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C7.172 13.342 5.75 12.428 5.75 11.314c0-1.113 1.422-2.028 2.934-2.028.423 0 .816.099 1.172.28.365.185.764.373 1.208.465.445.091.887.09 1.199-.015.312-.105.568-.292.734-.439a2 2 0 003.52-1.539 2 2 0 00-1.96-2.54H15a2 2 0 00-2 2v.5M8 7h.01M16 17h.01" />
              </svg>
              <span>Udostępnij pytanie</span>
            </button>
          </div>
        )}

        {/* Poll Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-800/50 rounded-xl p-4 md:p-6 border border-gray-700/50"
        >
          <h2 className="text-lg md:text-xl font-semibold text-white mb-4 md:mb-6">{poll.question}</h2>
          
          {submitted ? (
            <div className="text-center py-6 md:py-8">
              <div className="w-12 h-12 md:w-16 md:h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4">
                <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-base md:text-lg font-semibold text-white mb-2">Dziękujemy za odpowiedź!</h3>
              <p className="text-sm md:text-base text-gray-400">Twoja odpowiedź została zapisana.</p>
            </div>
          ) : (
            <div className="space-y-2 md:space-y-3">
              {poll.options.map((option: string, index: number) => (
                <button
                  key={index}
                  onClick={() => setSelectedOption(option)}
                  className={`w-full p-3 md:p-4 rounded-lg border transition-all duration-200 text-left text-sm md:text-base ${
                    selectedOption === option
                      ? 'bg-purple-600 border-purple-500 text-white'
                      : 'bg-gray-700/50 border-gray-600/50 text-gray-300 hover:bg-gray-700/70 hover:border-gray-500/50'
                  }`}
                >
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className={`w-4 h-4 rounded-full border-2 ${
                      selectedOption === option
                        ? 'bg-white border-white'
                        : 'border-gray-400'
                    }`}>
                      {selectedOption === option && (
                        <div className="w-2 h-2 bg-purple-600 rounded-full mx-auto mt-0.5"></div>
                      )}
                    </div>
                    <span>{option}</span>
                  </div>
                </button>
              ))}
              
              <button
                onClick={handleSubmit}
                disabled={!selectedOption}
                className={`w-full py-2.5 md:py-3 px-4 rounded-lg font-semibold transition-all duration-200 text-sm md:text-base ${
                  selectedOption
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : 'bg-gray-600 text-gray-400 cursor-not-allowed'
                }`}
              >
                Wyślij odpowiedź
              </button>
            </div>
          )}
        </motion.div>

        {/* Footer */}
        <div className="text-center mt-4 md:mt-8 mb-4 md:mb-8">
          <p className="text-gray-400 text-xs md:text-sm">Powered by Quest Business</p>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && poll && (
        <ShareModal
          type="poll"
          id={pollId}
          title={poll.question}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}
