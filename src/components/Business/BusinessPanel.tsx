import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, getDocs, query, orderBy, where, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../firebase';
import SurveyForm from './SurveyForm';
import BusinessQuestionForm from './BusinessQuestionForm';
import BusinessPollPreview from './BusinessPollPreview';

interface BusinessPanelProps {
  onBack: () => void;
}

interface BusinessPoll {
  id: string;
  question: string;
  options: string[];
  category: string;
  eventType: string;
  createdAt: Date;
  responses: number;
  companyId: string;
  votes?: { [key: string]: number };
}

interface BusinessSurvey {
  id: string;
  title: string;
  description: string;
  questions: Array<{
    question: string;
    options: string[];
    type: 'single' | 'multiple' | 'text';
  }>;
  eventType: string;
  createdAt: Date;
  responses: number;
  companyId: string;
  responsesData?: { [key: string]: any };
}

// Helper function for Polish plural forms
const pluralize = (count: number, singular: string, few: string, many: string) => {
  if (count === 1) return `${count} ${singular}`;
  
  const mod10 = count % 10;
  const mod100 = count % 100;
  
  // Liczby 2-4 używa "few", 5+ używa "many"
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return `${count} ${few}`;
  }
  
  return `${count} ${many}`;
};

export default function BusinessPanel({ onBack }: BusinessPanelProps) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'polls' | 'surveys'>('surveys');
  const [businessPolls, setBusinessPolls] = useState<BusinessPoll[]>([]);
  const [businessSurveys, setBusinessSurveys] = useState<BusinessSurvey[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [showSurveyForm, setShowSurveyForm] = useState(false);
  const [selectedPollId, setSelectedPollId] = useState<string | undefined>(undefined);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'poll' | 'survey', id: string, title: string } | null>(null);
  const [editingPoll, setEditingPoll] = useState<string | null>(null);
  
  // Filtry i wyszukiwarka
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'responses' | 'name'>('date');
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('');
  
  // Galeria slider - przykładowe obrazy
  const galleryImages = [
    { id: 1, title: 'Spotkanie Q1 2024', url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0' },
    { id: 2, title: 'Tech Summit', url: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678' },
    { id: 3, title: 'Team Building', url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c' },
    { id: 4, title: 'Business Conference', url: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2' },
    { id: 5, title: 'Workshop', url: 'https://images.unsplash.com/photo-1511578314322-379afb476865' }
  ];
  
  // Filtrowane dane
  const filteredPolls = businessPolls.filter(poll => {
    // Filtrowanie po typie eventu
    if (eventTypeFilter && poll.eventType !== eventTypeFilter) return false;
    
    // Filtrowanie po wyszukiwaniu
    if (!searchQuery) return true;
    const queryLower = searchQuery.toLowerCase();
    
    // Szukaj w pytaniu
    if (poll.question.toLowerCase().includes(queryLower)) return true;
    
    // Szukaj w opcjach (options)
    if (poll.options && Array.isArray(poll.options)) {
      const foundInOptions = poll.options.some(option => 
        option && typeof option === 'string' && option.toLowerCase().includes(queryLower)
      );
      if (foundInOptions) return true;
    }
    
    return false;
  });
  
  const filteredSurveys = businessSurveys.filter(survey => {
    // Filtrowanie po typie eventu
    if (eventTypeFilter && survey.eventType !== eventTypeFilter) return false;
    
    // Filtrowanie po wyszukiwaniu
    if (!searchQuery) return true;
    const queryLower = searchQuery.toLowerCase();
    
    // Szukaj w tytule
    if (survey.title.toLowerCase().includes(queryLower)) return true;
    
    // Szukaj w opisie
    if (survey.description?.toLowerCase().includes(queryLower)) return true;
    
    // Szukaj w pytaniach w ankiecie
    if (survey.questions && Array.isArray(survey.questions)) {
      const foundInQuestions = survey.questions.some(q => {
        if (q.question?.toLowerCase().includes(queryLower)) return true;
        if (q.options && Array.isArray(q.options)) {
          return q.options.some(opt => opt && typeof opt === 'string' && opt.toLowerCase().includes(queryLower));
        }
        return false;
      });
      if (foundInQuestions) return true;
    }
    
    return false;
  }).sort((a, b) => {
    if (sortBy === 'responses') return b.responses - a.responses;
    if (sortBy === 'name') return a.title.localeCompare(b.title);
    return b.createdAt.getTime() - a.createdAt.getTime(); // date
  });
  
  const sortedPolls = filteredPolls.sort((a, b) => {
    if (sortBy === 'responses') return b.responses - a.responses;
    if (sortBy === 'name') return a.question.localeCompare(b.question);
    return b.createdAt.getTime() - a.createdAt.getTime(); // date
  });

  // Pobierz pytania firmowe
  useEffect(() => {
    const fetchBusinessPolls = async () => {
      try {
        const pollsQuery = query(
          collection(db, 'businessPolls'),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(pollsQuery);
        const polls = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date()
        })) as BusinessPoll[];
        setBusinessPolls(polls);
      } catch (error) {
        console.error('Błąd podczas pobierania pytań firmowych:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBusinessPolls();
  }, []);

  // Pobierz ankiety firmowe
  useEffect(() => {
    const fetchBusinessSurveys = async () => {
      try {
        const surveysQuery = query(
          collection(db, 'businessSurveys'),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(surveysQuery);
        const surveys = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date()
        })) as BusinessSurvey[];
        setBusinessSurveys(surveys);
      } catch (error) {
        console.error('Błąd podczas pobierania ankiet firmowych:', error);
      }
    };

    fetchBusinessSurveys();
  }, []);

  const handleDeletePoll = async (pollId: string) => {
    try {
      await deleteDoc(doc(db, 'businessPolls', pollId));
      setBusinessPolls(prev => prev.filter(poll => poll.id !== pollId));
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Błąd podczas usuwania pytania:', error);
      alert('Wystąpił błąd podczas usuwania pytania');
    }
  };

  const handleDeleteSurvey = async (surveyId: string) => {
    try {
      await deleteDoc(doc(db, 'businessSurveys', surveyId));
      setBusinessSurveys(prev => prev.filter(survey => survey.id !== surveyId));
      setDeleteConfirm(null);
    } catch (error) {
      console.error('Błąd podczas usuwania ankiety:', error);
      alert('Wystąpił błąd podczas usuwania ankiety');
    }
  };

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

  const renderPollsList = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {loading ? (
        <div className="col-span-full flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400"></div>
        </div>
      ) : businessPolls.length === 0 ? (
        <div className="col-span-full text-center py-8 text-gray-400">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
          </svg>
          <p>Brak pytań firmowych</p>
          <p className="text-sm mt-2">Dodaj pierwsze pytanie dla swojej firmy</p>
        </div>
      ) : (
        sortedPolls.map((poll) => (
          <motion.div
            key={poll.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-5 hover:bg-gray-800/70 transition-all duration-300"
          >
            <div>
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500/20 via-blue-600/15 to-purple-500/20 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xl ring-2 ring-white/10 backdrop-blur-sm overflow-hidden">
                  <span className="relative z-10 text-white/80 text-lg font-bold">Q</span>
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-semibold text-white line-clamp-3">{poll.question}</h4>
                  <div className="flex items-center justify-start flex-wrap gap-2 text-sm mt-4">
                      <button
                        onClick={() => setEventTypeFilter(poll.eventType)}
                        className="px-3 py-0.5 bg-blue-800/20 text-blue-300 border border-blue-800/30 rounded-md hover:bg-blue-800/30 transition-colors font-medium"
                      >
                        {poll.eventType}
                      </button>
                      <span className="px-3 py-0.5 bg-blue-800/20 text-blue-300 border border-blue-800/30 rounded-md font-medium">
                        {poll.category}
                      </span>
                    </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-xs ml-12 mt-2">
                  <div className="flex items-center space-x-1">
                    <span className="text-blue-400 font-bold text-sm">{poll.responses}</span>
                    <span className="text-gray-400">odpowiedzi</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-green-400 font-bold text-sm">{poll.options.length}</span>
                    <span className="text-gray-400">opcji</span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedPollId(poll.id)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-all duration-300 text-sm font-medium"
                >
                  Więcej
                </button>
              </div>
            </div>
          </motion.div>
        ))
      )}
    </div>
  );

  const renderSurveysList = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {loading ? (
        <div className="col-span-full flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-400"></div>
        </div>
      ) : businessSurveys.length === 0 ? (
        <div className="col-span-full text-center py-8 text-gray-400">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p>Brak ankiet firmowych</p>
          <p className="text-sm mt-2">Stwórz pierwszą ankietę dla swojego eventu</p>
        </div>
      ) : (
        filteredSurveys.map((survey) => (
          <motion.div
            key={survey.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-800/50 border border-gray-700/50 rounded-lg p-5 hover:bg-gray-800/70 transition-all duration-300"
          >
            <div>
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-purple-500/20 via-purple-600/15 to-cyan-500/20 rounded-lg flex items-center justify-center flex-shrink-0 shadow-xl ring-2 ring-white/10 backdrop-blur-sm overflow-hidden">
                  <span className="relative z-10 text-white/80 text-lg font-bold">Q</span>
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-lg font-semibold text-white line-clamp-3 mb-1">{survey.title}</h4>
                  {survey.description && (
                    <p className="text-gray-500 text-sm line-clamp-1 mb-2">{survey.description}</p>
                  )}
                  <div className="flex items-center justify-start flex-wrap gap-2 text-sm mt-4">
                      <button
                        onClick={() => setEventTypeFilter(survey.eventType)}
                        className="px-3 py-0.5 bg-blue-800/20 text-blue-300 border border-blue-800/30 rounded-md hover:bg-blue-800/30 transition-colors font-medium"
                      >
                        {survey.eventType}
                      </button>
                    </div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 text-xs ml-12 mt-2">
                  <div className="flex items-center space-x-1">
                    <span className="text-purple-400 font-bold text-sm">{survey.questions.length}</span>
                    <span className="text-gray-400">pytania</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <span className="text-green-400 font-bold text-sm">{survey.responses}</span>
                    <span className="text-gray-400">odpowiedzi</span>
                  </div>
                </div>
                <button
                  onClick={() => navigate(`/biz/survey/preview/${survey.id}`)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-all duration-300 text-sm font-medium"
                >
                  Więcej
                </button>
              </div>
            </div>
          </motion.div>
        ))
      )}
    </div>
  );


  return (
    <div>
      {/* Content */}
      <div className="max-w-7xl mx-auto">
        {/* Gallery Slider */}
        <div className="mb-6 overflow-hidden rounded-lg border border-gray-700/50 bg-gray-800/30 backdrop-blur-sm">
          <div className="relative h-48 md:h-64 w-full overflow-hidden">
            <div className="flex animate-scroll" style={{ animation: 'scroll 30s linear infinite' }}>
              {galleryImages.map((img, index) => (
                <div key={img.id} className="relative h-48 md:h-64 min-w-[250px] md:min-w-[300px] flex-shrink-0">
                  <img
                    src={img.url}
                    alt={img.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-transparent to-transparent" />
                  <div className="absolute bottom-2 md:bottom-4 left-2 md:left-4 text-white z-10">
                    <h4 className="text-sm md:text-lg font-bold">{img.title}</h4>
                  </div>
                </div>
              ))}
            </div>
            <style>{`
              @keyframes scroll {
                0% { transform: translateX(0); }
                100% { transform: translateX(-${galleryImages.length * 300}px); }
              }
            `}</style>
          </div>
        </div>

        {/* Combined Action Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between bg-gray-800/50 rounded-lg p-2 mb-6 gap-2">
          {/* Quick Search and Filters */}
          <div className="flex items-center space-x-2 md:space-x-4 flex-1 w-full md:w-auto">
            {/* Quick Search */}
            <div className="relative flex-1 md:flex-initial">
              <input
                type="text"
                placeholder="Szybkie wyszukiwanie..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-2 md:px-3 py-1.5 pl-7 md:pl-8 bg-gray-700/50 border border-gray-600/50 rounded-lg text-white placeholder-gray-400 text-xs focus:outline-none focus:border-blue-500/50 transition-colors w-full md:w-48"
              />
              <svg className="absolute left-2 md:left-2.5 top-1.5 w-3 h-3 md:w-3.5 md:h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            {/* Event Type Filter */}
            <div className="flex items-center space-x-1 hidden md:flex">
              <svg className="w-3 md:w-4 h-3 md:h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="px-1 md:px-2 py-1 bg-gray-700/50 border border-gray-600/50 rounded text-white text-xs focus:outline-none focus:border-blue-500/50 transition-colors"
              >
                <option value="">Wszystkie eventy</option>
                <option value="Konferencja">Konferencja</option>
                <option value="Szkolenie">Szkolenie</option>
                <option value="Spotkanie zespołu">Spotkanie zespołu</option>
                <option value="Event firmowy">Event firmowy</option>
                <option value="Badanie rynku">Badanie rynku</option>
                <option value="Ocena pracowników">Ocena pracowników</option>
                <option value="Feedback klientów">Feedback klientów</option>
                <option value="Inne">Inne</option>
              </select>
            </div>

            {/* Sort */}
            <div className="flex items-center space-x-1">
              <svg className="w-3 md:w-4 h-3 md:h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
              </svg>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-1 md:px-2 py-1 bg-gray-700/50 border border-gray-600/50 rounded text-white text-xs focus:outline-none focus:border-blue-500/50 transition-colors"
              >
                <option value="date">Data</option>
                <option value="responses">Odpowiedzi</option>
                <option value="name">Nazwa</option>
              </select>
            </div>

            {/* Clear Filters */}
            {(searchQuery || eventTypeFilter) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setEventTypeFilter('');
                }}
                className="text-xs text-gray-400 hover:text-gray-300 hover:underline transition-colors px-2"
              >
                Wyczyść filtry
              </button>
            )}

            {/* Testowe przyciski - ukryte na środku */}
            <div className="hidden md:flex items-center space-x-2 text-xs text-gray-500 px-4">
              {activeTab === 'polls' ? (
                <button
                  onClick={async () => {
                    try {
                      const newQuestions = [
                        {
                          question: 'Która technologia AI będzie miała największy wpływ na Twoją branżę w 2024?',
                          options: [
                            'ChatGPT i generatywne AI',
                            'Automatyzacja procesów',
                            'Uczenie maszynowe dla analityki',
                            'Sztuczna inteligencja w customer service',
                            'Inne'
                          ],
                          eventType: 'Badanie rynku',
                          category: 'Technologia',
                          createdAt: new Date(),
                          responses: 0,
                          companyId: 'default-company'
                        },
                        {
                          question: 'Jak oceniasz wpływ hybrydowego modelu pracy na produktywność Twojego zespołu?',
                          options: [
                            'Znacznie zwiększa produktywność',
                            'Lekko zwiększa produktywność',
                            'Nie ma wpływu',
                            'Lekko zmniejsza produktywność',
                            'Znacznie zmniejsza produktywność'
                          ],
                          eventType: 'Ocena pracowników',
                          category: 'Zarządzanie',
                          createdAt: new Date(),
                          responses: 0,
                          companyId: 'default-company'
                        }
                      ];
                      
                      for (const question of newQuestions) {
                        await addDoc(collection(db, 'businessPolls'), question);
                      }
                      
                      const pollsQuery = query(
                        collection(db, 'businessPolls'),
                        orderBy('createdAt', 'desc')
                      );
                      const snapshot = await getDocs(pollsQuery);
                      const polls = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                        createdAt: doc.data().createdAt?.toDate() || new Date()
                      })) as BusinessPoll[];
                      setBusinessPolls(polls);
                      alert('Dodano 2 nowe pytania biznesowe!');
                    } catch (error) {
                      console.error('Błąd podczas dodawania testowych pytań:', error);
                      alert('Wystąpił błąd podczas dodawania pytań');
                    }
                  }}
                  className="hover:text-gray-300 transition-colors"
                >
                  Testowe pytania
                </button>
              ) : (
                <button
                  onClick={async () => {
                    try {
                      const testSurvey = {
                        title: 'Ocena Konferencji Tech Innovation 2024',
                        description: 'Pomóż nam ulepszyć przyszłe wydarzenia - Twoja opinia jest dla nas ważna',
                        eventType: 'Konferencja',
                        questions: [
                          {
                            question: 'Jak oceniasz ogólną jakość konferencji?',
                            type: 'single',
                            options: ['Bardzo dobra', 'Dobra', 'Średnia', 'Słaba', 'Bardzo słaba'],
                            required: true
                          },
                          {
                            question: 'Które elementy konferencji były najbardziej wartościowe?',
                            type: 'multiple',
                            options: ['Prezentacje keynotes', 'Sesje warsztatowe', 'Networking', 'Panel dyskusyjny', 'Wystawa technologiczna'],
                            required: true
                          },
                          {
                            question: 'Co ulepszylibyśmy w przyszłych edycjach?',
                            type: 'text',
                            options: [],
                            required: false
                          },
                          {
                            question: 'Jak prawdopodobnie polecisz tę konferencję innym?',
                            type: 'single',
                            options: ['Na pewno polecę', 'Prawdopodobnie polecę', 'Nie jestem pewny/pewna', 'Raczej nie polecę', 'Zdecydowanie nie polecę'],
                            required: true
                          }
                        ],
                        createdAt: new Date(),
                        responses: 0,
                        companyId: 'default-company',
                        responsesData: {}
                      };
                      
                      await addDoc(collection(db, 'businessSurveys'), testSurvey);
                      
                      const surveysQuery = query(
                        collection(db, 'businessSurveys'),
                        orderBy('createdAt', 'desc')
                      );
                      const snapshot = await getDocs(surveysQuery);
                      const surveys = snapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                        createdAt: doc.data().createdAt?.toDate() || new Date()
                      })) as BusinessSurvey[];
                      setBusinessSurveys(surveys);
                      alert('Dodano testową ankietę biznesową!');
                    } catch (error) {
                      console.error('Błąd podczas dodawania testowej ankiety:', error);
                      alert('Wystąpił błąd podczas dodawania ankiety');
                    }
                  }}
                  className="hover:text-gray-300 transition-colors"
                >
                  Testowa ankieta
                </button>
              )}
            </div>
          </div>

          {/* Statystyki - osobna sekcja */}
          <div className="flex items-center space-x-4 mr-4 text-xs border-r border-gray-600/30 pr-4">
            <div className="flex items-center space-x-1">
              <span className="font-bold text-blue-400">{businessPolls.length}</span>
              <span className="text-gray-400">Pytania</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="font-bold text-purple-400">{businessSurveys.length}</span>
              <span className="text-gray-400">Ankiety</span>
            </div>
            <div className="flex items-center space-x-1">
              <span className="font-bold text-green-400">
                {businessPolls.reduce((sum, poll) => sum + poll.responses, 0) + 
                 businessSurveys.reduce((sum, survey) => sum + survey.responses, 0)}
              </span>
              <span className="text-gray-400">Odpowiedzi</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center space-x-2">
            {activeTab === 'polls' ? (
              <>
                <button
                  onClick={() => setShowQuestionForm(true)}
                  className="flex items-center space-x-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-all duration-200 text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                  </svg>
                  <span>Dodaj pytanie</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setShowSurveyForm(true)}
                  className="flex items-center space-x-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md transition-all duration-200 text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Stwórz ankietę</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tab Switch - poniżej menu */}
        <div className="flex items-center justify-start mb-4">
          <div className="inline-flex bg-gray-800/50 rounded-lg p-0.5 border border-gray-700/50">
            {[
              { id: 'surveys', label: 'Ankiety' },
              { id: 'polls', label: 'Pytania' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-1.5 rounded-md transition-all duration-200 text-xs ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {activeTab === 'polls' && renderPollsList()}
            {activeTab === 'surveys' && renderSurveysList()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showQuestionForm && (
          <BusinessQuestionForm
            onClose={() => setShowQuestionForm(false)}
            onSuccess={() => {
              // Odśwież listę pytań
              const fetchBusinessPolls = async () => {
                try {
                  const pollsQuery = query(
                    collection(db, 'businessPolls'),
                    orderBy('createdAt', 'desc')
                  );
                  const snapshot = await getDocs(pollsQuery);
                  const polls = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date()
                  })) as BusinessPoll[];
                  setBusinessPolls(polls);
                } catch (error) {
                  console.error('Błąd podczas pobierania pytań firmowych:', error);
                }
              };
              fetchBusinessPolls();
            }}
          />
        )}

        {editingPoll && (
          <BusinessQuestionForm
            pollData={businessPolls.find(p => p.id === editingPoll)}
            onClose={() => setEditingPoll(null)}
            onSuccess={() => {
              // Odśwież listę pytań
              const fetchBusinessPolls = async () => {
                try {
                  const pollsQuery = query(
                    collection(db, 'businessPolls'),
                    orderBy('createdAt', 'desc')
                  );
                  const snapshot = await getDocs(pollsQuery);
                  const polls = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date()
                  })) as BusinessPoll[];
                  setBusinessPolls(polls);
                  setEditingPoll(null);
                } catch (error) {
                  console.error('Błąd podczas pobierania pytań firmowych:', error);
                }
              };
              fetchBusinessPolls();
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSurveyForm && (
          <SurveyForm
            onClose={() => setShowSurveyForm(false)}
            onSuccess={() => {
              // Odśwież listę ankiet
              const fetchBusinessSurveys = async () => {
                try {
                  const surveysQuery = query(
                    collection(db, 'businessSurveys'),
                    orderBy('createdAt', 'desc')
                  );
                  const snapshot = await getDocs(surveysQuery);
                  const surveys = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                    createdAt: doc.data().createdAt?.toDate() || new Date()
                  })) as BusinessSurvey[];
                  setBusinessSurveys(surveys);
                } catch (error) {
                  console.error('Błąd podczas pobierania ankiet firmowych:', error);
                }
              };
              fetchBusinessSurveys();
            }}
          />
        )}
      </AnimatePresence>

      {/* Poll Preview Modal */}
      <AnimatePresence>
        {selectedPollId && (
          <BusinessPollPreview
            poll={businessPolls.find(p => p.id === selectedPollId)!}
            onClose={() => setSelectedPollId(undefined)}
            onDelete={(id) => setDeleteConfirm({ type: 'poll', id, title: businessPolls.find(p => p.id === id)?.question || '' })}
          />
        )}
      </AnimatePresence>


      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirm && (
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
              className="w-full max-w-md bg-gray-900/95 backdrop-blur-xl border border-red-500/30 rounded-xl shadow-2xl shadow-red-500/20 p-6"
            >
              <div className="text-center">
                <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-500/20 mb-4">
                  <svg className="h-6 w-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                </div>
                
                <h3 className="text-lg font-medium text-white mb-2">
                  Potwierdź usunięcie
                </h3>
                
                <p className="text-gray-400 text-sm mb-6">
                  Czy na pewno chcesz usunąć {deleteConfirm.type === 'poll' ? 'pytanie' : 'ankietę'} "{deleteConfirm.title}"?
                  <br />
                  <span className="text-red-400 font-medium">Ta operacja jest nieodwracalna!</span>
                </p>
                
                <div className="flex space-x-3">
                  <button
                    onClick={() => setDeleteConfirm(null)}
                    className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200"
                  >
                    Anuluj
                  </button>
                  <button
                    onClick={() => {
                      if (deleteConfirm.type === 'poll') {
                        handleDeletePoll(deleteConfirm.id);
                      } else {
                        handleDeleteSurvey(deleteConfirm.id);
                      }
                    }}
                    className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200"
                  >
                    Usuń
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
