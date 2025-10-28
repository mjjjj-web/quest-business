import { useState, useEffect, createContext, useContext } from 'react';

interface TokenContextType {
  tokens: number;
  addTokens: (amount: number) => void;
  spendTokens: (amount: number) => boolean;
  hasEnoughTokens: (amount: number) => boolean;
  refreshTokens: () => void;
  addPointsForQuestion: () => void;
  purchaseTokens: (packageId: string) => Promise<boolean>;
  removeTokens: (amount: number) => void;
}

const TokenContext = createContext<TokenContextType | undefined>(undefined);

export function TokenProvider({ children }: { children: React.ReactNode }) {
  // Inicjalizacja tokenów z localStorage lub domyślnie 3
  const [tokens, setTokens] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const savedTokens = localStorage.getItem('quest-tokens');
      return savedTokens ? parseInt(savedTokens, 10) : 3;
    }
    return 3;
  });

  // Zapisywanie tokenów do localStorage przy każdej zmianie
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('quest-tokens', tokens.toString());
    }
  }, [tokens]);

  // Reset tokenów do domyślnej wartości dla istniejących użytkowników
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasResetTokens = localStorage.getItem('quest-tokens-reset-to-3');
      if (!hasResetTokens) {
        setTokens(3);
        localStorage.setItem('quest-tokens-reset-to-3', 'true');
        console.log('💰 Zresetowano tokeny do domyślnej wartości (3)');
      }
    }
  }, []);

  const addTokens = (amount: number) => {
    setTokens(prev => prev + amount);
  };

  const removeTokens = (amount: number) => {
    setTokens(prev => Math.max(0, prev - amount));
  };

  const spendTokens = (amount: number): boolean => {
    if (tokens >= amount) {
      setTokens(prev => prev - amount);
      return true;
    }
    return false;
  };

  const hasEnoughTokens = (amount: number): boolean => {
    return tokens >= amount;
  };

  const refreshTokens = () => {
    // Symulacja oglądania reklam - dodaje 5 tokenów
    addTokens(5);
  };

  const addPointsForQuestion = () => {
    // Dodaj 1 punkt za dodanie pytania
    addTokens(1);
    console.log("🎯 Użytkownik otrzymał +1 punkt za dodanie pytania!");
  };

  const purchaseTokens = async (packageId: string): Promise<boolean> => {
    // Definicja pakietów tokenów
    const tokenPackages = {
      'small': { tokens: 10, price: 2.99, name: 'Mały pakiet' },
      'medium': { tokens: 25, price: 6.99, name: 'Średni pakiet' },
      'large': { tokens: 50, price: 12.99, name: 'Duży pakiet' },
      'premium': { tokens: 100, price: 24.99, name: 'Premium pakiet' }
    };

    const packageInfo = tokenPackages[packageId as keyof typeof tokenPackages];
    if (!packageInfo) {
      console.error('❌ Nieznany pakiet tokenów:', packageId);
      return false;
    }

    try {
      // Tutaj będzie integracja z systemem płatności
      console.log(`💳 Rozpoczynam zakup pakietu: ${packageInfo.name} (${packageInfo.tokens} tokenów za ${packageInfo.price} PLN)`);
      
      // Symulacja procesu płatności
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Po udanej płatności dodaj tokeny
      addTokens(packageInfo.tokens);
      console.log(`✅ Zakup zakończony! Dodano ${packageInfo.tokens} tokenów`);
      
      return true;
    } catch (error) {
      console.error('❌ Błąd podczas zakupu tokenów:', error);
      return false;
    }
  };

  return (
    <TokenContext.Provider value={{ 
      tokens, 
      addTokens, 
      spendTokens, 
      hasEnoughTokens, 
      refreshTokens,
      addPointsForQuestion,
      purchaseTokens,
      removeTokens
    }}>
      {children}
    </TokenContext.Provider>
  );
}

export function useTokens() {
  const context = useContext(TokenContext);
  if (context === undefined) {
    throw new Error('useTokens must be used within a TokenProvider');
  }
  return context;
}