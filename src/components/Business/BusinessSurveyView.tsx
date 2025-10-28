import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../../firebase';
import ShareModal from './ShareModal';

interface BusinessSurveyViewProps {
  surveyId: string;
}

export default function BusinessSurveyView({ surveyId }: BusinessSurveyViewProps) {
  const [survey, setSurvey] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string | string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  useEffect(() => {
    const fetchSurvey = async () => {
      console.log('Fetching survey with ID:', surveyId);
      try {
        const surveyDoc = await getDoc(doc(db, 'businessSurveys', surveyId));
        console.log('Survey document exists:', surveyDoc.exists());
        if (surveyDoc.exists()) {
          setSurvey({
            id: surveyDoc.id,
            ...surveyDoc.data(),
            createdAt: surveyDoc.data().createdAt?.toDate() || new Date()
          });
          console.log('Survey loaded successfully');
        } else {
          console.log('Survey not found in database');
        }
      } catch (error) {
        console.error('Błąd podczas pobierania ankiety:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSurvey();
  }, [surveyId]);

  const handleAnswerChange = (questionIndex: number, answer: string | string[]) => {
    setAnswers(prev => ({
      ...prev,
      [questionIndex]: answer
    }));
  };

  const handleNext = () => {
    const currentQ = survey.questions[currentQuestion];
    
    // Sprawdź czy pytanie jest wymagane i czy zostało wypełnione
    if (currentQ.required !== false) {
      const currentAnswer = answers[currentQuestion];
      if (!currentAnswer || (Array.isArray(currentAnswer) && currentAnswer.length === 0)) {
        alert('Proszę odpowiedzieć na to pytanie przed przejściem dalej');
        return;
      }
    }
    
    if (currentQuestion < survey.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleSubmit = async () => {
    // Sprawdź czy wszystkie wymagane pytania zostały wypełnione
    for (let i = 0; i < survey.questions.length; i++) {
      const question = survey.questions[i];
      if (question.required !== false) {
        const answer = answers[i];
        if (!answer || (Array.isArray(answer) && answer.length === 0)) {
          alert(`Proszę odpowiedzieć na wymagane pytanie: "${question.question}"`);
          setCurrentQuestion(i); // Przejdź do pytania, które wymaga odpowiedzi
          return;
        }
      }
    }

    try {
      // Zapisz odpowiedzi do Firebase
      const surveyRef = doc(db, 'businessSurveys', surveyId);
      const timestamp = Date.now();
      await updateDoc(surveyRef, {
        responses: increment(1),
        [`responsesData.${timestamp}`]: answers
      });
      
      setSubmitted(true);
    } catch (error) {
      console.error('Błąd podczas zapisywania odpowiedzi:', error);
      alert('Wystąpił błąd podczas zapisywania odpowiedzi');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">Ankieta nie została znaleziona</h1>
          <p className="text-gray-400">Ta ankieta może zostać usunięta lub link jest nieprawidłowy.</p>
        </div>
      </div>
    );
  }

  const question = survey.questions[currentQuestion];
  const isLastQuestion = currentQuestion === survey.questions.length - 1;
  const isFirstQuestion = currentQuestion === 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-950 via-slate-900 to-zinc-900 text-white">
      <style>{`
        /* Ukryj MobileHeader i BottomNavigation dla ankiet */
        header.mobile-header,
        nav.bottom-nav,
        [class*="mobile-header"],
        [class*="bottom-nav"] {
          display: none !important;
        }
        /* Zablokuj scroll na body gdy ankieta */
        html, body {
          overflow: hidden;
        }
      `}</style>
      <div className="h-screen overflow-y-auto max-w-2xl mx-auto p-2 md:p-4 pt-2 md:pt-8">
        {/* Header - kompaktowy na mobile */}
        <div className="text-center mb-3 md:mb-8">
          <div className="w-10 h-10 md:w-16 md:h-16 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-2 md:mb-4">
            <svg className="w-5 h-5 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h1 className="text-lg md:text-2xl font-bold text-white mb-1 md:mb-2">{survey.title}</h1>
          {survey.description && (
            <p className="text-sm md:text-base text-gray-400 mb-1 md:mb-2 hidden md:block">{survey.description}</p>
          )}
          <p className="text-xs md:text-sm text-gray-500">{survey.eventType}</p>
        </div>

        {/* Progress */}
        <div className="mb-4 md:mb-6">
          <div className="flex justify-between text-xs md:text-sm text-gray-400 mb-2">
            <span>Pytanie {currentQuestion + 1} z {survey.questions.length}</span>
            <span>{Math.round(((currentQuestion + 1) / survey.questions.length) * 100)}%</span>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-1.5 md:h-2">
            <div 
              className="bg-purple-600 h-1.5 md:h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestion + 1) / survey.questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {submitted ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800/50 rounded-xl p-6 md:p-8 border border-gray-700/50 text-center"
          >
            <div className="w-12 h-12 md:w-16 md:h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3 md:mb-4">
              <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-base md:text-lg font-semibold text-white mb-2">Dziękujemy za wypełnienie ankiety!</h3>
            <p className="text-sm md:text-base text-gray-400">Twoje odpowiedzi zostały zapisane.</p>
          </motion.div>
        ) : (
          <motion.div
            key={currentQuestion}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-gray-800/50 rounded-xl p-4 md:p-6 border border-gray-700/50"
          >
            <h2 className="text-lg md:text-xl font-semibold text-white mb-4 md:mb-6">{question.question}</h2>
            
            {question.type === 'text' ? (
              <textarea
                value={answers[currentQuestion] as string || ''}
                onChange={(e) => handleAnswerChange(currentQuestion, e.target.value)}
                className="w-full p-3 md:p-4 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 h-24 md:h-32 resize-none text-sm md:text-base"
                placeholder="Wpisz swoją odpowiedź..."
              />
            ) : (
              <div className="space-y-2 md:space-y-3">
                {question.options.map((option: string, index: number) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (question.type === 'single') {
                        handleAnswerChange(currentQuestion, option);
                      } else if (question.type === 'multiple') {
                        const currentAnswers = (answers[currentQuestion] as string[]) || [];
                        const newAnswers = currentAnswers.includes(option)
                          ? currentAnswers.filter(a => a !== option)
                          : [...currentAnswers, option];
                        handleAnswerChange(currentQuestion, newAnswers);
                      }
                    }}
                    className={`w-full p-3 md:p-4 rounded-lg border transition-all duration-200 text-left text-sm md:text-base ${
                      question.type === 'single' 
                        ? (answers[currentQuestion] === option
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-gray-700/50 border-gray-600/50 text-gray-300 hover:bg-gray-700/70 hover:border-gray-500/50')
                        : ((answers[currentQuestion] as string[]) || []).includes(option)
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-gray-700/50 border-gray-600/50 text-gray-300 hover:bg-gray-700/70 hover:border-gray-500/50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-4 h-4 rounded-full border-2 ${
                        question.type === 'single' 
                          ? (answers[currentQuestion] === option
                              ? 'bg-white border-white'
                              : 'border-gray-400')
                          : ((answers[currentQuestion] as string[]) || []).includes(option)
                              ? 'bg-white border-white'
                              : 'border-gray-400'
                      }`}>
                        {question.type === 'single' 
                          ? (answers[currentQuestion] === option && (
                              <div className="w-2 h-2 bg-blue-600 rounded-full mx-auto mt-0.5"></div>
                            ))
                          : ((answers[currentQuestion] as string[]) || []).includes(option) && (
                              <div className="w-2 h-2 bg-blue-600 rounded-full mx-auto mt-0.5"></div>
                            )
                        }
                      </div>
                      <span>{option}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
            
            {/* Navigation */}
            <div className="flex justify-between mt-4 md:mt-8 gap-2">
              <button
                onClick={handlePrevious}
                disabled={isFirstQuestion}
                className={`px-3 md:px-4 py-2 rounded-lg transition-all duration-200 text-sm md:text-base ${
                  isFirstQuestion
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : 'bg-gray-600 hover:bg-gray-500 text-white'
                }`}
              >
                Poprzednie
              </button>
              
              {isLastQuestion ? (
                <button
                  onClick={handleSubmit}
                  className="px-4 md:px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all duration-200 text-sm md:text-base"
                >
                  Wyślij ankietę
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="px-3 md:px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all duration-200 text-sm md:text-base"
                >
                  Następne
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <div className="text-center mt-4 md:mt-8 mb-4 md:mb-8">
          <p className="text-gray-400 text-xs md:text-sm">Powered by Quest Business</p>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && survey && (
        <ShareModal
          type="survey"
          id={surveyId}
          title={survey.title}
          onClose={() => setShowShareModal(false)}
        />
      )}
    </div>
  );
}
