import React, { createContext, useContext, useState, ReactNode } from 'react';

interface AdContextType {
  isAdPlaying: boolean;
  setIsAdPlaying: (playing: boolean) => void;
  showAd: boolean;
  setShowAd: (show: boolean) => void;
  onAdComplete: (() => void) | null;
  setOnAdComplete: (callback: (() => void) | null) => void;
}

const AdContext = createContext<AdContextType | undefined>(undefined);

export function AdProvider({ children }: { children: ReactNode }) {
  const [isAdPlaying, setIsAdPlaying] = useState(false);
  const [showAd, setShowAd] = useState(false);
  const [onAdComplete, setOnAdComplete] = useState<(() => void) | null>(null);

  return (
    <AdContext.Provider value={{ 
      isAdPlaying, 
      setIsAdPlaying, 
      showAd, 
      setShowAd, 
      onAdComplete, 
      setOnAdComplete 
    }}>
      {children}
    </AdContext.Provider>
  );
}

export function useAd() {
  const context = useContext(AdContext);
  if (context === undefined) {
    throw new Error('useAd must be used within an AdProvider');
  }
  return context;
}
