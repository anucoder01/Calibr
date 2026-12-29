import { useState, useMemo, type ReactNode } from 'react';
import { DataContext } from './useData';
import { createSampleDataset, type RoleMapping } from '../utils/sampleData';
import { computeFairnessAnalysis, type FairnessAnalysisResult } from '../utils/fairnessEngine';
import { useSettings } from './useSettings';
import type { AuditSnapshot } from './useData';

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { thresholds } = useSettings();
  const [rawData, setRawData] = useState<any[]>(() => createSampleDataset().data);
  const [columns, setColumns] = useState<string[]>(() => createSampleDataset().columns);
  const [schema, setSchema] = useState<RoleMapping>(() => createSampleDataset().mapping);
  const [datasetName, setDatasetName] = useState<string>('German Credit Benchmark (240 records)');
  const [referenceGroup, setReferenceGroup] = useState<string | undefined>(() => localStorage.getItem('calibr-reference-group') || undefined);
  const [audits, setAudits] = useState<AuditSnapshot[]>(() => {
    try { return JSON.parse(localStorage.getItem('calibr-audit-history') || '[]'); } catch { return []; }
  });

  const fairnessResult: FairnessAnalysisResult = useMemo(() => {
    return computeFairnessAnalysis(rawData, schema, thresholds, referenceGroup);
  }, [rawData, schema, thresholds, referenceGroup]);

  const saveAudit = () => {
    const snapshot: AuditSnapshot = { id: crypto.randomUUID(), date: new Date().toISOString(), datasetName, records: rawData.length, score: fairnessResult.aggregateScore, metrics: fairnessResult.metrics.map(({ id, name, value }) => ({ id, name, value })) };
    setAudits(current => { const next = [snapshot, ...current].slice(0, 50); localStorage.setItem('calibr-audit-history', JSON.stringify(next)); return next; });
  };
  const importAudits = (items: AuditSnapshot[]) => {
    const valid = items.filter(item => item && typeof item.id === 'string' && typeof item.date === 'string' && Array.isArray(item.metrics));
    setAudits(current => {
      const next = [...valid, ...current.filter(old => !valid.some(item => item.id === old.id))].slice(0, 50);
      localStorage.setItem('calibr-audit-history', JSON.stringify(next));
      return next;
    });
  };
  const updateReferenceGroup = (value: string) => {
    setReferenceGroup(value || undefined);
    if (value) localStorage.setItem('calibr-reference-group', value);
    else localStorage.removeItem('calibr-reference-group');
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
    <DataContext.Provider value={{ rawData, columns, schema, datasetName, fairnessResult, setUploadedData, loadSampleDataset, clearData, audits, saveAudit, deleteAudit, importAudits, updateReferenceGroup }}>
      {children}
    </DataContext.Provider>
  );
};
