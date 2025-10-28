import React, { createContext, useContext, useState, useEffect } from 'react';

export type AppMode = 'consumer' | 'business';

interface AppModeContextType {
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  toggleMode: () => void;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

export function AppModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<AppMode>(() => {
    const saved = localStorage.getItem('quest-app-mode');
    return (saved as AppMode) || 'consumer';
  });

  useEffect(() => {
    localStorage.setItem('quest-app-mode', mode);
  }, [mode]);

  const toggleMode = () => {
    setMode(prev => prev === 'consumer' ? 'business' : 'consumer');
  };

  return (
    <AppModeContext.Provider value={{ mode, setMode, toggleMode }}>
      {children}
    </AppModeContext.Provider>
  );
}

export function useAppMode() {
  const context = useContext(AppModeContext);
  if (context === undefined) {
    throw new Error('useAppMode must be used within an AppModeProvider');
  }
  return context;
}
