import React, { createContext, useContext, useState, ReactNode } from 'react';

interface SettingsContextType {
  isPlainEnglishMode: boolean;
  togglePlainEnglishMode: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isPlainEnglishMode, setIsPlainEnglishMode] = useState(false);

  const togglePlainEnglishMode = () => {
    setIsPlainEnglishMode((prev) => !prev);
  };

  return (
    <SettingsContext.Provider value={{ isPlainEnglishMode, togglePlainEnglishMode }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
