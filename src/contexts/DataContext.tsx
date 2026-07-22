import React, { createContext, useContext, useState, ReactNode } from 'react';

export type RoleMapping = Record<string, 'feature' | 'target' | 'protected' | 'id' | 'exclude'>;

interface DataContextType {
  rawData: any[];
  columns: string[];
  schema: RoleMapping;
  setUploadedData: (data: any[], cols: string[], mapping: RoleMapping) => void;
  clearData: () => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [rawData, setRawData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [schema, setSchema] = useState<RoleMapping>({});

  const setUploadedData = (data: any[], cols: string[], mapping: RoleMapping) => {
    setRawData(data);
    setColumns(cols);
    setSchema(mapping);
  };

  const clearData = () => {
    setRawData([]);
    setColumns([]);
    setSchema({});
  };

  return (
    <DataContext.Provider value={{ rawData, columns, schema, setUploadedData, clearData }}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
