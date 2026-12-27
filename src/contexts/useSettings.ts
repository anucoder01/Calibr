import { createContext, useContext } from 'react';

export interface SettingsContextType {
  isPlainEnglishMode: boolean;
  togglePlainEnglishMode: () => void;
  thresholds: { spd: number; di: number; eo: number; ind: number };
  updateThreshold: (metric: 'spd' | 'di' | 'eo' | 'ind', value: number) => void;
}

export const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};

