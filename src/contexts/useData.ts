import { createContext, useContext } from 'react';
import type { RoleMapping } from '../utils/sampleData';
import type { FairnessAnalysisResult } from '../utils/fairnessEngine';

export interface DataContextType {
  rawData: any[];
  columns: string[];
  schema: RoleMapping;
  datasetName: string;
  fairnessResult: FairnessAnalysisResult;
  setUploadedData: (data: any[], cols: string[], mapping: RoleMapping, name?: string) => void;
  loadSampleDataset: () => void;
  clearData: () => void;
  audits: AuditSnapshot[];
  saveAudit: () => void;
  deleteAudit: (id: string) => void;
  importAudits: (items: AuditSnapshot[]) => void;
  updateReferenceGroup: (value: string) => void;
}

export interface AuditSnapshot { id: string; date: string; datasetName: string; records: number; score: number; metrics: Array<{ id: string; name: string; value: number }> }

export const DataContext = createContext<DataContextType | undefined>(undefined);

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
