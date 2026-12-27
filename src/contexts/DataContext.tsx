import { useState, useMemo, useEffect, type ReactNode } from 'react';
import { DataContext } from './useData';
import { createSampleDataset, type RoleMapping } from '../utils/sampleData';
import { computeFairnessAnalysis, type FairnessAnalysisResult } from '../utils/fairnessEngine';
import { useSettings } from './useSettings';
import type { AuditSnapshot } from './useData';

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { thresholds } = useSettings();
  const [rawData, setRawData] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [schema, setSchema] = useState<RoleMapping>({});
  const [datasetName, setDatasetName] = useState<string>('German Credit Benchmark (Sample)');
  const [audits, setAudits] = useState<AuditSnapshot[]>(() => {
    try { return JSON.parse(localStorage.getItem('calibr-audit-history') || '[]'); } catch { return []; }
  });

  // Initialize with sample benchmark so app opens with real calculated data
  useEffect(() => {
    const { data, columns: cols, mapping } = createSampleDataset();
    setRawData(data);
    setColumns(cols);
    setSchema(mapping);
    setDatasetName('German Credit Benchmark (240 records)');
  }, []);

  const fairnessResult: FairnessAnalysisResult = useMemo(() => {
    return computeFairnessAnalysis(rawData, schema, thresholds);
  }, [rawData, schema, thresholds]);

  const saveAudit = () => {
    const snapshot: AuditSnapshot = { id: crypto.randomUUID(), date: new Date().toISOString(), datasetName, records: rawData.length, score: fairnessResult.aggregateScore, metrics: fairnessResult.metrics.map(({ id, name, value }) => ({ id, name, value })) };
    setAudits(current => { const next = [snapshot, ...current].slice(0, 50); localStorage.setItem('calibr-audit-history', JSON.stringify(next)); return next; });
  };
  const deleteAudit = (id: string) => setAudits(current => { const next = current.filter(a => a.id !== id); localStorage.setItem('calibr-audit-history', JSON.stringify(next)); return next; });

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
    <DataContext.Provider value={{ rawData, columns, schema, datasetName, fairnessResult, setUploadedData, loadSampleDataset, clearData, audits, saveAudit, deleteAudit }}>
      {children}
    </DataContext.Provider>
  );
};
