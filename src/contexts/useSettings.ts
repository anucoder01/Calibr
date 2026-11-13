import { createContext, useContext } from 'react';

export interface SettingsContextType {
  isPlainEnglishMode: boolean;
  togglePlainEnglishMode: () => void;
}

export const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

