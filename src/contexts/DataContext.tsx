import { useState, useMemo, useEffect, type ReactNode } from 'react';
import { DataContext } from './useData';
import { createSampleDataset, type RoleMapping } from '../utils/sampleData';
import { computeFairnessAnalysis, type FairnessAnalysisResult } from '../utils/fairnessEngine';

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [rawData, setRawData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [schema, setSchema] = useState<RoleMapping>({});
  const [datasetName, setDatasetName] = useState<string>('German Credit Benchmark (Sample)');

  // Initialize with sample benchmark so app opens with real calculated data
  useEffect(() => {
    const { data, columns: cols, mapping } = createSampleDataset();
    setRawData(data);
    setColumns(cols);
    setSchema(mapping);
    setDatasetName('German Credit Benchmark (240 records)');
  }, []);

  const fairnessResult: FairnessAnalysisResult = useMemo(() => {
    return computeFairnessAnalysis(rawData, schema);
  }, [rawData, schema]);

  const setUploadedData = (data: any[], cols: string[], mapping: RoleMapping, name?: string) => {
    setRawData(data);
    setColumns(cols);
    setSchema(mapping);
    if (name) {
      setDatasetName(name);
    } else {
      setDatasetName(`Custom Dataset (${data.length} records)`);
    }
  };

  const loadSampleDataset = () => {
    const { data, columns: cols, mapping } = createSampleDataset();
    setUploadedData(data, cols, mapping, 'German Credit Benchmark (240 records)');
  };

  const clearData = () => {
    setRawData([]);
    setColumns([]);
    setSchema({});
    setDatasetName('No Dataset Loaded');
  };

  return (
    <DataContext.Provider value={{ rawData, columns, schema, datasetName, fairnessResult, setUploadedData, loadSampleDataset, clearData }}>
      {children}
    </DataContext.Provider>
  );
};
