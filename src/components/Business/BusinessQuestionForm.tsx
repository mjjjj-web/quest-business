import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';

interface QuestionFormProps {
  onClose: () => void;
  onSuccess: () => void;
  pollData?: any; // Dane do edycji
}

export default function QuestionForm({ onClose, onSuccess, pollData }: QuestionFormProps) {
  const [question, setQuestion] = useState(pollData?.question || '');
  const [options, setOptions] = useState(pollData?.options || ['', '']);
  const [eventType, setEventType] = useState(pollData?.eventType || '');
  const [category, setCategory] = useState(pollData?.category || '');
  const [loading, setLoading] = useState(false);

  const eventTypes = [
    'Konferencja',
    'Szkolenie',
    'Spotkanie zespołu',
    'Event firmowy',
    'Badanie rynku',
    'Ocena pracowników',
    'Feedback klientów',
    'Inne'
  ];

  const categories = [
    'Zarządzanie',
    'HR',
    'Marketing',
    'Sprzedaż',
    'Produkt',
    'Technologia',
    'Finanse',
    'Operacje',
    'Inne'
  ];

  const addOption = () => {
    setOptions([...options, '']);
  };

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, value: string) => {
    setOptions(options.map((opt, i) => i === index ? value : opt));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!question.trim() || !eventType || !category || options.some(opt => !opt.trim())) {
      alert('Proszę wypełnić wszystkie wymagane pola');
      return;
    }

    setLoading(true);

    try {
      const questionData = {
        question: question.trim(),
        options: options.filter(opt => opt.trim()),
        eventType,
        category,
        createdAt: pollData?.createdAt || new Date(),
        responses: pollData?.responses || 0,
        companyId: pollData?.companyId || 'default-company'
      };

      if (pollData?.id) {
        // Edycja istniejącego pytania
        await updateDoc(doc(db, 'businessPolls', pollData.id), questionData);
      } else {
        // Dodawanie nowego pytania
        await addDoc(collection(db, 'businessPolls'), questionData);
      }
      
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Błąd podczas zapisywania pytania:', error);
      alert('Wystąpił błąd podczas zapisywania pytania');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="w-full max-w-2xl bg-gray-900/95 backdrop-blur-xl border border-blue-500/30 rounded-xl shadow-2xl shadow-blue-500/20 max-h-[90vh] flex flex-col relative overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700/30 flex-shrink-0">
          <h2 className="text-lg font-bold text-white">{pollData?.id ? 'Edytuj pytanie firmowe' : 'Dodaj pytanie firmowe'}</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-800/50 rounded-lg transition-all duration-300 hover:scale-110 active:scale-95"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            {/* Question */}
            <div>
              <label className="block text-base font-semibold text-gray-200 mb-3">
                Treść pytania *
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 h-24 resize-none text-base"
                placeholder="Wpisz treść pytania..."
                required
              />
            </div>

            {/* Event Type and Category in Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Event Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Typ eventu *
                </label>
                <select
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-base"
                  required
                >
                  <option value="">Wybierz typ eventu</option>
                  {eventTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {/* Category */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-2">
                  Kategoria *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-base"
                  required
                >
                  <option value="">Wybierz kategorię</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Options */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-semibold text-gray-300">
                  Opcje odpowiedzi *
                </label>
                <button
                  type="button"
                  onClick={addOption}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors duration-200"
                >
                  + Dodaj opcję
                </button>
              </div>
              
              <div className="space-y-3">
                {options.map((option, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <input
                      type="text"
                      value={option}
                      onChange={(e) => updateOption(index, e.target.value)}
                      className="flex-1 px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 text-base"
                      placeholder={`Opcja ${index + 1}`}
                      required
                    />
                    {options.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeOption(index)}
                        className="p-1 text-red-400 hover:text-red-300 hover:bg-red-900/20 rounded transition-colors duration-200"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-4 pt-5 border-t border-gray-700/30 mt-5">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors duration-200 text-base"
            >
              Anuluj
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition-colors duration-200 flex items-center space-x-2 text-base font-medium"
            >
              {loading && (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              )}
              <span>{loading ? (pollData?.id ? 'Zapisywanie...' : 'Dodawanie...') : (pollData?.id ? 'Zapisz zmiany' : 'Dodaj pytanie')}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
