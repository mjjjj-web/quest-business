import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from "react";
import { usePolls } from "../hooks/usePolls";
import { useVoting } from "../hooks/useVoting";
import { useFavorites } from "../hooks/useFavorites";
import { useComments } from "../hooks/useComments";

interface AppContextType {
  // Stan aplikacji
  currentView: string;
  setCurrentView: (view: string) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
  showSearch: boolean;
  setShowSearch: (show: boolean) => void;
  showTokenPurchase: boolean;
  setShowTokenPurchase: (show: boolean) => void;
  
  // Wyszukiwanie i filtrowanie
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  sortBy: string;
  setSortBy: (sortBy: string) => void;
  
  // ID użytkownika
  userId: string;
  
  // Funkcje pomocnicze
  resetToDefaultView: () => void;
  handleViewChange: (view: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  // Stan aplikacji
  const [currentView, setCurrentView] = useState<string>("polls");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [showForm, setShowForm] = useState<boolean>(false);
  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [showTokenPurchase, setShowTokenPurchase] = useState<boolean>(false);
  
  // Wyszukiwanie i filtrowanie
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  
  // ID użytkownika - tymczasowo generowane
  const [userId] = useState<string>(() => {
    const saved = localStorage.getItem('quest-user-id');
    if (saved) {
      return saved;
    }
    const newId = "user-" + Date.now();
    localStorage.setItem('quest-user-id', newId);
    return newId;
  });

  // Debugowanie userId - tylko przy inicjalizacji
  useEffect(() => {
    console.log("🔍 AppContext - userId zainicjalizowany:", userId);
  }, []); // Pusty dependency array - tylko przy mount

  // Reset do domyślnego widoku
  const resetToDefaultView = useCallback(() => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSortBy('date');
    setCurrentView('polls');
  }, []);

  // Obsługa zmiany widoku z dodatkową logiką
  const handleViewChange = useCallback((view: string) => {
    setCurrentView(view);
    
    // Zamykanie sidebar na mobile przy zmianie widoku
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
    
    // Zamykanie wyszukiwarki przy zmianie widoku
    setShowSearch(false);
  }, []);

  const value: AppContextType = {
    // Stan aplikacji
    currentView,
    setCurrentView,
    sidebarOpen,
    setSidebarOpen,
    showForm,
    setShowForm,
    showSearch,
    setShowSearch,
    showTokenPurchase,
    setShowTokenPurchase,
    
    // Wyszukiwanie i filtrowanie
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    sortBy,
    setSortBy,
    
    // ID użytkownika
    userId,
    
    // Funkcje pomocnicze
    resetToDefaultView,
    handleViewChange
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

// Hook do używania kontekstu
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

// Hook do używania wszystkich hooków aplikacji
export const useAppHooks = () => {
  const polls = usePolls();
  const voting = useVoting();
  const favorites = useFavorites();
  const comments = useComments();

  return {
    polls,
    voting,
    favorites,
    comments
  };
};
