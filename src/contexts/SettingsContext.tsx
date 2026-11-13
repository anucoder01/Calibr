import { useState, type ReactNode } from 'react';
import { SettingsContext } from './useSettings';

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
