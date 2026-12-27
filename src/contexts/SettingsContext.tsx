import { useState, type ReactNode } from 'react';
import { SettingsContext } from './useSettings';

export const SettingsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isPlainEnglishMode, setIsPlainEnglishMode] = useState(false);
  const [thresholds, setThresholds] = useState<{ spd: number; di: number; eo: number; ind: number }>(() => {
    try { return { spd: 0.05, di: 0.8, eo: 0.05, ind: 90, ...JSON.parse(localStorage.getItem('calibr-thresholds') || '{}') }; }
    catch { return { spd: 0.05, di: 0.8, eo: 0.05, ind: 90 }; }
  });

  const togglePlainEnglishMode = () => {
    setIsPlainEnglishMode((prev) => !prev);
  };
  const updateThreshold = (metric: 'spd' | 'di' | 'eo' | 'ind', value: number) => {
    setThresholds(current => {
      const next = { ...current, [metric]: value };
      localStorage.setItem('calibr-thresholds', JSON.stringify(next));
      return next;
    });
  };

  return (
    <SettingsContext.Provider value={{ isPlainEnglishMode, togglePlainEnglishMode, thresholds, updateThreshold }}>
      {children}
    </SettingsContext.Provider>
  );
};
