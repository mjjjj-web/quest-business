import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import ShareModal from './ShareModal';
import QRCode from 'qrcode';
import SurveyTitleDecorator from './SurveyTitleDecorator';

// Helper function for Polish plural forms
const pluralize = (count: number, singular: string, few: string, many: string) => {
  if (count === 1) return `${count} ${singular}`;
  
  const mod10 = count % 10;
  const mod100 = count % 100;
  
  // Liczby 22-24, 32-34, etc. używają "few"
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${count} ${few}`;
  }
  
  return `${count} ${many}`;
};

export default function BusinessSurveyPreviewPage() {
  const { surveyId } = useParams<{ surveyId: string }>();
  const navigate = useNavigate();
  const [survey, setSurvey] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showResultsShareModal, setShowResultsShareModal] = useState(false);
  const [selectedQuestionIndex, setSelectedQuestionIndex] = useState<number | null>(null);
  const [shareText, setShareText] = useState<string>('');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [showQRModal, setShowQRModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);

  // Kolory w odcieniach ciemnego niebieskiego dla czytelności
  const optionColors = [
    'bg-blue-600',     // Ciemniejszy niebieski
    'bg-blue-700',     
    'bg-blue-800',     
    'bg-blue-900',     
    'bg-indigo-600',     // Indigo dla różnorodności
    'bg-blue-600',     // Powtarzamy dla większej liczby opcji
    'bg-blue-700',
    'bg-blue-800',
    'bg-blue-900',
    'bg-indigo-600'
  ];

  const getOptionColor = (index: number) => {
    return optionColors[index % optionColors.length];
  };

  // Pobierz dane ankiety
  useEffect(() => {
    const fetchSurvey = async () => {
      if (!surveyId) return;
      try {
        const surveyRef = doc(db, 'businessSurveys', surveyId);
        const surveyDoc = await getDoc(surveyRef);
        if (surveyDoc.exists()) {
          setSurvey({ id: surveyDoc.id, ...surveyDoc.data() });
        }
      } catch (error) {
        console.error('Błąd podczas pobierania ankiety:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSurvey();
  }, [surveyId]);

  const getAnswerStats = (questionIndex: number) => {
    if (!survey?.responsesData) return {};
    
    const question = survey.questions[questionIndex];
    const stats: { [key: string]: number } = {};
    
    Object.values(survey.responsesData).forEach((response: any) => {
      const answer = response[questionIndex];
      if (answer) {
        if (question.type === 'single') {
          stats[answer] = (stats[answer] || 0) + 1;
        } else if (question.type === 'multiple' && Array.isArray(answer)) {
          answer.forEach((option: string) => {
            stats[option] = (stats[option] || 0) + 1;
          });
        }
      }
    });
    
    return stats;
  };

  const exportToExcel = () => {
    if (survey.responses === 0 || !survey.responsesData || Object.keys(survey.responsesData).length === 0) {
      alert('Brak odpowiedzi do eksportu. Ankieta jest pusta.');
      return;
    }

    // Przygotuj dane
    const rows: string[][] = [];
    
    // Nagłówki
    const headers = ['Pytanie', 'Odpowiedź', 'Czas'];
    rows.push(headers);
    
    // Dane
    Object.entries(survey.responsesData).forEach(([timestamp, responses]: [string, any]) => {
      survey.questions.forEach((question: any, index: number) => {
        const answer = responses[index];
        const answerText = Array.isArray(answer) ? answer.join(', ') : (answer || 'Brak odpowiedzi');
        rows.push([
          question.question,
          answerText,
          new Date(parseInt(timestamp)).toLocaleString('pl-PL')
        ]);
      });
    });
    
    // Konwertuj do CSV
    const csv = rows.map(row => row.map(cell => `"${cell}"`).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${survey.title}-wyniki-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportToPDF = () => {
    if (survey.responses === 0 || !survey.responsesData || Object.keys(survey.responsesData).length === 0) {
      alert('Brak odpowiedzi do eksportu. Ankieta jest pusta.');
      return;
    }
    // Prosta wersja PDF poprzez print
    alert('Funkcjonalność eksportu do PDF będzie dostępna wkrótce. Użyj eksportu do Excel lub drukuj stronę.');
  };

  const generateQR = async () => {
    try {
      const baseUrl = window.location.origin;
      const surveyUrl = `${baseUrl}/biz/survey/${surveyId}`;
      const qrDataUrl = await QRCode.toDataURL(surveyUrl, {
        width: 512,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });
      setQrCodeDataUrl(qrDataUrl);
      setShowQRModal(true);
    } catch (error) {
      console.error('Błąd podczas generowania kodu QR:', error);
      alert('Wystąpił błąd podczas generowania kodu QR');
    }
  };

  const handleDelete = async () => {
    if (deleteConfirm && surveyId) {
      try {
        await deleteDoc(doc(db, 'businessSurveys', surveyId));
        navigate('/biz');
      } catch (error) {
        console.error('Błąd podczas usuwania ankiety:', error);
        alert('Wystąpił błąd podczas usuwania ankiety');
      }
    }
  };

  const handleRefresh = async () => {
    if (!surveyId) return;
    setLoading(true);
    try {
      const surveyRef = doc(db, 'businessSurveys', surveyId);
      const surveyDoc = await getDoc(surveyRef);
      if (surveyDoc.exists()) {
        setSurvey({ id: surveyDoc.id, ...surveyDoc.data() });
      }
    } catch (error) {
      console.error('Błąd podczas odświeżania ankiety:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-xl font-bold text-white mb-2">Ankieta nie została znaleziona</h2>
          <button
            onClick={() => navigate('/biz')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200"
          >
            Wróć do panelu
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <style>
        {`
          .business-preview-scroll::-webkit-scrollbar {
            width: 8px;
          }
          .business-preview-scroll::-webkit-scrollbar-track {
            background: rgba(59, 130, 246, 0.1);
          }
          .business-preview-scroll::-webkit-scrollbar-thumb {
            background: linear-gradient(180deg, rgba(59, 130, 246, 0.7), rgba(99, 102, 241, 0.7));
            border-radius: 4px;
          }
          .business-preview-scroll::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(180deg, rgba(59, 130, 246, 0.9), rgba(99, 102, 241, 0.9));
          }
        `}
      </style>
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white relative overflow-hidden">
        <style>{`
          /* Ukryj wszystkie menu w podglądzie ankiet */
          header.mobile-header,
          nav.bottom-nav,
          [class*="mobile-header"],
          [class*="bottom-nav"] {
            display: none !important;
          }
        `}</style>
        {/* Animated Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-800/30 via-gray-800/30 to-zinc-800/30 animate-pulse"></div>
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22ffffff%22%20fill-opacity%3D%220.03%22%3E%3Ccircle%20cx%3D%2230%22%20cy%3D%2230%22%20r%3D%221%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-40"></div>
      {/* Header */}
      <div className="sticky top-0 z-50 bg-gray-900/95 backdrop-blur-xl border-b border-gray-700/50">
        <div className="max-w-7xl mx-auto px-2 md:px-4 py-3 md:py-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-2 md:space-x-4 flex-1 min-w-0">
              <button
                onClick={() => navigate('/biz')}
                className="flex items-center space-x-1 md:space-x-2 text-white hover:text-gray-300 transition-colors flex-shrink-0"
              >
                <svg className="w-4 md:w-5 h-4 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="font-semibold text-sm md:text-base hidden md:inline">Wróć</span>
              </button>
              <div className="h-6 w-px bg-gray-700 hidden md:block"></div>
              <h2 className="text-sm md:text-lg font-bold text-white truncate">Podgląd ankiety firmowej</h2>
            </div>
            <div className="flex items-center space-x-1 md:space-x-2 flex-shrink-0">
              <button
                onClick={generateQR}
                className="px-2 md:px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors duration-200 text-xs flex items-center space-x-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-3v2a8 8 0 01-8-8V9a8 8 0 018-8h3v1M6 7h10a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2V9a2 2 0 012-2z" />
                </svg>
                <span className="hidden md:inline">Pokaż QR</span>
              </button>
              <button
                onClick={() => setShowShareModal(true)}
                className="px-2 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors duration-200 text-xs hidden md:flex"
              >
                Udostępnij ankietę
              </button>
              <button
                onClick={() => setShowDownloadModal(true)}
                disabled={survey.responses === 0}
                className="px-2 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors duration-200 text-xs flex items-center space-x-1 hidden md:flex"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <span>Pobierz wyniki</span>
              </button>
              <button
                onClick={() => setShowEditModal(true)}
                className="px-2 md:px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors duration-200 text-xs flex items-center space-x-1"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span className="hidden md:inline">Edytuj</span>
              </button>
            </div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-2 md:px-4 py-4 md:py-6 overflow-y-auto max-h-[calc(100vh-100px)] md:max-h-[calc(100vh-120px)] business-preview-scroll">
          <div className="max-w-3xl mx-auto space-y-3 md:space-y-5">
            {/* Survey Info */}
            <div className="bg-gray-800/50 rounded-lg p-6 border border-gray-700/50">
              <SurveyTitleDecorator title={survey.title} />
              
              {survey.description && (
                <p className="text-gray-400 text-base mb-4 text-center">{survey.description}</p>
              )}
              
              <div className="flex items-center justify-center space-x-4 text-sm">
                <span className="flex items-center text-gray-400">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                  {survey.eventType}
                </span>
                <span className="flex items-center text-gray-400">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  {pluralize(survey.questions.length, 'pytanie', 'pytania', 'pytań')}
                </span>
                <span className="flex items-center text-gray-400">
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {pluralize(survey.responses, 'odpowiedź', 'odpowiedzi', 'odpowiedzi')}
                </span>
              </div>
            </div>

            {/* Results */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-md font-semibold text-white">Wyniki ankiety</h4>
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="text-blue-400 hover:text-blue-300 text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-1"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>Odśwież wyniki</span>
                </button>
              </div>
              
              {survey.questions.map((question: any, index: number) => {
                const stats = getAnswerStats(index);
                const totalResponses = Object.values(stats).reduce((sum, count) => sum + count, 0);
                
                return (
                  <div key={index} className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="text-lg font-semibold text-white flex-1">
                        <span className="text-blue-400 mr-2 text-xl">Pytanie {index + 1}:</span>
                        {question.question}
                      </h5>
                      <button
                        onClick={() => {
                          if (!survey) {
                            alert('Ankieta nie jest jeszcze załadowana');
                            return;
                          }
                          
                          // Generuj wyniki dla tego konkretnego pytania
                          const questionData = question.options ? 
                            question.options.map((opt: string) => {
                              const count = stats[opt] || 0;
                              const percentage = totalResponses > 0 ? Math.round((count / totalResponses) * 100) : 0;
                              return `${opt}: ${count} (${percentage}%)`;
                            }).join('\n')
                            : 'Brak wyników';
                          
                          const shareUrl = `${window.location.origin}/biz/survey/${surveyId}`;
                          const text = `Wyniki z ankiety: ${survey.title}\n\n${question.question}\n${questionData}\n\nZobacz pełne wyniki: ${shareUrl}`;
                          
                          setShareText(text);
                          setSelectedQuestionIndex(index);
                          setShowResultsShareModal(true);
                        }}
                        className="ml-2 px-3 py-1.5 bg-blue-600/80 hover:bg-blue-600 text-white rounded-lg transition-colors duration-200 flex items-center space-x-1.5"
                        title="Udostępnij wyniki"
                      >
                        <span className="text-xs">Udostępnij</span>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.935-2.186 2.25 2.25 0 00-3.935 2.186z" />
                        </svg>
                      </button>
                    </div>
                    
                    {question.type === 'text' ? (
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {survey.responsesData && Object.values(survey.responsesData).map((response: any, responseIndex: number) => {
                          const textAnswer = response[index];
                          if (!textAnswer) return null;
                          
                          return (
                            <div key={`${index}-${responseIndex}`} className="bg-gray-700/30 rounded-lg p-2 border border-gray-600/30">
                              <p className="text-gray-300 text-sm whitespace-pre-wrap">{textAnswer}</p>
                            </div>
                          );
                        })}
                        {survey.responsesData && Object.values(survey.responsesData).filter((response: any) => response[index]).length === 0 && (
                          <p className="text-gray-400 text-xs">Brak odpowiedzi</p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {question.options.map((option: string, optionIndex: number) => {
                          const count = stats[option] || 0;
                          const percentage = totalResponses > 0 ? Math.round((count / totalResponses) * 100) : 0;
                          
                          return (
                            <div key={optionIndex} className="space-y-1">
                              <div className="flex items-center justify-between gap-3">
                                <div className="text-white text-base font-medium flex-1">{option}</div>
                                <span className="text-gray-300 text-xs font-medium whitespace-nowrap">{count} ({percentage}%)</span>
                              </div>
                              <div className="w-full bg-gray-700 rounded-full h-2.5">
                                <div 
                                  className="bg-blue-900 h-2.5 rounded-full transition-all duration-500"
                                  style={{ width: `${percentage}%` }}
                                ></div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

          </div>

          {/* Floating button to view survey - Wyniesiony poza kontener */}
          <div className="fixed bottom-4 md:bottom-8 right-4 md:right-8 z-50">
            <button
              onClick={() => {
                const surveyUrl = `${window.location.origin}/biz/survey/${surveyId}`;
                window.open(surveyUrl, '_blank');
              }}
              className="px-5 py-3 bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white rounded-lg transition-all duration-200 flex items-center space-x-2 shadow-2xl font-medium text-sm hover:scale-105"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              <span>Podgląd ankiety</span>
            </button>
          </div>

        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <ShareModal
          type="survey"
          id={survey.id}
          title={survey.title}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* QR Modal */}
      {showQRModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQRModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gray-900/95 backdrop-blur-xl border border-cyan-500/30 rounded-xl shadow-2xl shadow-cyan-500/20 p-6 max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Kod QR ankiety</h3>
              <button
                onClick={() => setShowQRModal(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="text-center">
              {qrCodeDataUrl && (
                <img src={qrCodeDataUrl} alt="QR Code" className="mx-auto mb-4 rounded-lg" />
              )}
              <p className="text-gray-400 text-sm mb-4">
                Zeskanuj kod QR, aby szybko udostępnić ankietę
              </p>
              
              {/* Quest Branding */}
              <div className="flex items-center justify-center space-x-2 mb-4">
                <div className="w-6 h-6 bg-gradient-to-br from-emerald-500/20 via-emerald-600/15 to-green-500/20 rounded-lg flex items-center justify-center shadow-xl ring-2 ring-white/10 backdrop-blur-sm overflow-hidden">
                  <span className="relative z-10 text-white/80 text-sm font-bold">Q</span>
                </div>
                <span className="text-emerald-400 font-bold text-sm">Quest</span>
              </div>
              
              {qrCodeDataUrl && (
                <button
                  onClick={async () => {
                    try {
                      // Utwórz canvas z QR i brandingiem
                      const canvas = document.createElement('canvas');
                      const ctx = canvas.getContext('2d');
                      const qrImg = new Image();
                      
                      await new Promise((resolve) => {
                        qrImg.onload = () => {
                          const padding = 40;
                          const brandingHeight = 60;
                          canvas.width = qrImg.width + (padding * 2);
                          canvas.height = qrImg.height + brandingHeight + (padding * 2);
                          
                          // Białe tło
                          ctx!.fillStyle = '#ffffff';
                          ctx!.fillRect(0, 0, canvas.width, canvas.height);
                          
                          // QR kod
                          ctx!.drawImage(qrImg, padding, padding);
                          
                          // Branding Quest poniżej QR
                          ctx!.fillStyle = '#10b981';
                          ctx!.font = 'bold 24px Arial';
                          ctx!.textAlign = 'center';
                          ctx!.fillText('Quest', canvas.width / 2, qrImg.height + padding + 30);
                          
                          ctx!.fillStyle = '#6b7280';
                          ctx!.font = '12px Arial';
                          ctx!.fillText('Technologia ankiet', canvas.width / 2, qrImg.height + padding + 50);
                          
                          resolve(null);
                        };
                        qrImg.src = qrCodeDataUrl;
                      });
                      
                      // Pobierz
                      canvas.toBlob((blob) => {
                        const link = document.createElement('a');
                        link.download = `qr-code-survey-${surveyId}.png`;
                        link.href = URL.createObjectURL(blob!);
                        link.click();
                        URL.revokeObjectURL(link.href);
                      });
                    } catch (error) {
                      console.error('Błąd podczas generowania QR z brandingiem:', error);
                    }
                  }}
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg transition-colors duration-200 text-sm"
                >
                  Pobierz QR
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gray-900/95 backdrop-blur-xl border border-red-500/30 rounded-xl shadow-2xl shadow-red-500/20 p-6 max-w-md"
          >
            <h3 className="text-lg font-medium text-white mb-2">
              Potwierdź usunięcie
            </h3>
            
            <p className="text-gray-400 text-sm mb-6">
              Czy na pewno chcesz usunąć ankietę "{survey.title}"?
              <br />
              <span className="text-red-400 font-medium">Ta operacja jest nieodwracalna!</span>
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={() => setDeleteConfirm(false)}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors duration-200"
              >
                Anuluj
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200"
              >
                Usuń
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Results Share Modal */}
      {showResultsShareModal && selectedQuestionIndex !== null && survey && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowResultsShareModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-gray-900/95 backdrop-blur-xl border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-500/20 max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Udostępnij wyniki</h3>
              <button
                onClick={() => setShowResultsShareModal(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Social Media Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareText)}`;
                    window.open(url, '_blank');
                  }}
                  className="flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white rounded-lg transition-all duration-200"
                >
                  <span className="text-xl">📘</span>
                  <span className="font-medium">Facebook</span>
                </button>
                
                <button
                  onClick={() => {
                    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
                    window.open(url, '_blank');
                  }}
                  className="flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-black to-gray-900 hover:from-gray-900 hover:to-black text-white rounded-lg transition-all duration-200"
                >
                  <span className="text-xl">𝕏</span>
                  <span className="font-medium">X (Twitter)</span>
                </button>
                
                <button
                  onClick={() => {
                    const url = `https://www.instagram.com/direct/new/?text=${encodeURIComponent(shareText)}`;
                    window.open(url, '_blank');
                  }}
                  className="flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-pink-600 via-purple-600 to-orange-600 hover:from-pink-700 hover:via-purple-700 hover:to-orange-700 text-white rounded-lg transition-all duration-200"
                >
                  <span className="text-xl">📷</span>
                  <span className="font-medium">Instagram</span>
                </button>
                
                <button
                  onClick={async () => {
                    try {
                      if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(shareText);
                      } else {
                        const textArea = document.createElement('textarea');
                        textArea.value = shareText;
                        textArea.style.position = 'fixed';
                        textArea.style.opacity = '0';
                        document.body.appendChild(textArea);
                        textArea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textArea);
                      }
                      alert('Skopiowano do schowka!');
                    } catch (error) {
                      console.error('Błąd kopiowania:', error);
                    }
                  }}
                  className="flex items-center justify-center space-x-2 p-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg transition-all duration-200"
                >
                  <span className="text-xl">📋</span>
                  <span className="font-medium">Skopiuj</span>
                </button>
              </div>
              
              {/* Preview */}
              <div className="bg-gray-800/50 rounded-lg p-3 border border-gray-700/50">
                <p className="text-xs text-gray-400 mb-1">Podgląd:</p>
                <p className="text-sm text-gray-300 whitespace-pre-wrap line-clamp-3">{shareText}</p>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Download Modal */}
      {showDownloadModal && survey && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowDownloadModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-gray-900/95 backdrop-blur-xl border border-emerald-500/30 rounded-xl shadow-2xl shadow-emerald-500/20 max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Pobierz wyniki</h3>
              <button
                onClick={() => setShowDownloadModal(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-3">
              {/* Excel Tile */}
              <button
                onClick={() => {
                  exportToExcel();
                  setShowDownloadModal(false);
                }}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-br from-emerald-900/30 to-green-900/30 rounded-lg border border-emerald-500/30 hover:border-emerald-500/50 transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-semibold text-white">Excel (CSV)</h4>
                    <p className="text-xs text-gray-400">Pobierz plik z pełnymi danymi</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>

              {/* PDF Tile */}
              <button
                onClick={() => {
                  exportToPDF();
                  setShowDownloadModal(false);
                }}
                className="w-full flex items-center justify-between p-4 bg-gradient-to-br from-red-900/30 to-orange-900/30 rounded-lg border border-red-500/30 hover:border-red-500/50 transition-all duration-200 hover:scale-105"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-red-600 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <h4 className="text-sm font-semibold text-white">PDF</h4>
                    <p className="text-xs text-gray-400">Wygeneruj raport w PDF</p>
                  </div>
                </div>
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>

            <div className="mt-6 p-3 bg-gray-800/50 rounded-lg border border-gray-700/50">
              <p className="text-xs text-gray-400">
                Pobrano odpowiedzi: <span className="text-white font-semibold">{survey.responses}</span>
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Edit Modal */}
      {showEditModal && survey && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowEditModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="bg-gray-900/95 backdrop-blur-xl border border-purple-500/30 rounded-xl shadow-2xl shadow-purple-500/20 w-full max-w-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Edytuj ankietę</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <p className="text-gray-400 text-sm mb-6">
              Funkcjonalność edycji ankiety jest w przygotowaniu. W międzyczasie możesz usunąć i utworzyć nową ankietę.
            </p>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setDeleteConfirm(true);
                }}
                className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Usuń ankietę</span>
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors duration-200"
              >
                Anuluj
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
      </div>
    </>
  );
}
