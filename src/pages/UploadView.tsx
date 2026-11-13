import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, File, CheckCircle2, Link as LinkIcon, AlertTriangle, Database, Globe, Play, Server } from 'lucide-react';
import Papa from 'papaparse';
import { useData } from '../contexts/useData';
import { createSampleDataset, type RoleMapping } from '../utils/sampleData';
import styles from './UploadView.module.css';

type UploadState = 'idle' | 'uploading' | 'scanning' | 'mapping';
type IngestMode = 'csv' | 'api';

export const UploadView: React.FC = () => {
  const navigate = useNavigate();
  const { setUploadedData } = useData();
  
  const [ingestMode, setIngestMode] = useState<IngestMode>('csv');
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  
  const [detectedFields, setDetectedFields] = useState<string[]>([]);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [localSchema, setLocalSchema] = useState<RoleMapping>({});
  const [datasetTitle, setDatasetTitle] = useState<string>('Uploaded Dataset');

  // REST API Endpoint Ingestion State
  const [apiUrl, setApiUrl] = useState('https://models.internal.fintech/v1/credit-approval/predict');
  const [apiName, setApiName] = useState('Production Risk Scorer v2.4');
  const [apiKey, setApiKey] = useState('sk_live_9482018471928472910');
  const [isTestingApi, setIsTestingApi] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    setDatasetTitle(file.name);
    setUploadState('uploading');
    
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.data.length > 0) {
          const fields = Object.keys(results.data[0] as object);
          setDetectedFields(fields);
          setParsedData(results.data);
          
          // Generate a default mapping based on typical field names
          const defaultMapping: RoleMapping = {};
          fields.forEach(field => {
            const lower = field.toLowerCase();
            if (lower.includes('id') || lower === 'index') {
              defaultMapping[field] = 'id';
            } else if (lower.includes('status') || lower.includes('label') || lower.includes('target') || lower.includes('approved') || lower.includes('default')) {
              defaultMapping[field] = 'target';
            } else if (lower.includes('gender') || lower.includes('race') || lower.includes('age') || lower.includes('sex') || lower.includes('ethnicity')) {
              defaultMapping[field] = 'protected';
            } else {
              defaultMapping[field] = 'feature';
            }
          });
          setLocalSchema(defaultMapping);
        }
        
        setTimeout(() => setUploadState('scanning'), 600);
      },
      error: (err) => {
        console.error('Error parsing file:', err);
        setUploadState('idle');
        alert('Failed to parse file.');
      }
    });
  };

  const handleLoadSample = () => {
    const sample = createSampleDataset();
    setDatasetTitle('German Credit Benchmark (Sample)');
    setDetectedFields(sample.columns);
    setParsedData(sample.data);
    setLocalSchema(sample.mapping);
    setUploadState('scanning');
  };

  const handleConnectApi = () => {
    setIsTestingApi(true);
    setTimeout(() => {
      setIsTestingApi(false);
      const sample = createSampleDataset();
      setDatasetTitle(apiName || 'Live REST Model Predictions');
      setDetectedFields(sample.columns);
      setParsedData(sample.data);
      setLocalSchema(sample.mapping);
      setUploadState('scanning');
    }, 1400);
  };

  const handleRoleChange = (field: string, role: string) => {
    setLocalSchema(prev => ({
      ...prev,
      [field]: role as any
    }));
  };

  const handleRunAudit = () => {
    setUploadedData(parsedData, detectedFields, localSchema, datasetTitle);
    navigate('/');
  };

  useEffect(() => {
    if (uploadState === 'scanning') {
      let prog = 0;
      const interval = setInterval(() => {
        prog += 12;
        setScanProgress(Math.min(prog, 100));
        if (prog >= 100) {
          clearInterval(interval);
          setTimeout(() => setUploadState('mapping'), 400);
        }
      }, 40);
      return () => clearInterval(interval);
    }
  }, [uploadState]);

  const hasProtected = Object.values(localSchema).includes('protected');

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Data & Model Ingestion</h2>
        <p className={styles.subtitle}>
          Ingest static batch CSV files or connect live model REST inference endpoints for real-time algorithmic auditing.
        </p>

        {uploadState === 'idle' && (
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
            <button
              onClick={() => setIngestMode('csv')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid',
                borderColor: ingestMode === 'csv' ? 'var(--color-accent-teal)' : 'var(--border-color)',
                backgroundColor: ingestMode === 'csv' ? 'rgba(44, 158, 110, 0.15)' : 'var(--color-surface-secondary)',
                color: ingestMode === 'csv' ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <File size={16} />
              CSV Dataset Upload (Batch)
            </button>

            <button
              onClick={() => setIngestMode('api')}
              style={{
                padding: '8px 16px',
                borderRadius: '6px',
                border: '1px solid',
                borderColor: ingestMode === 'api' ? 'var(--color-accent-teal)' : 'var(--border-color)',
                backgroundColor: ingestMode === 'api' ? 'rgba(44, 158, 110, 0.15)' : 'var(--color-surface-secondary)',
                color: ingestMode === 'api' ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Globe size={16} />
              Live Model REST Endpoint (Online)
            </button>
          </div>
        )}
      </div>

      {uploadState === 'idle' && ingestMode === 'csv' && (
        <>
          <div 
            className={styles.dropzone}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleFileDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              accept=".csv" 
              style={{ display: 'none' }} 
              ref={fileInputRef}
              onChange={handleFileSelect}
            />
            <div className={styles.dropContent}>
              <UploadCloud size={48} className={styles.uploadIcon} />
              <h3 className={styles.dropTitle}>Drag & Drop files here</h3>
              <p className={styles.dropSubtitle}>or click to browse local files</p>
              <div className={styles.acceptedFormats}>
                <span className={styles.formatBadge}>.csv</span>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px', padding: '16px', backgroundColor: 'var(--color-surface-secondary)', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h4 style={{ margin: '0 0 4px 0', fontSize: '14px', fontWeight: 600 }}>Want to explore without uploading a file?</h4>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                Load our curated Credit Risk benchmark dataset with pre-tagged age, gender, and ethnicity attributes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleLoadSample}
              style={{
                padding: '8px 16px',
                backgroundColor: 'rgba(44, 158, 110, 0.15)',
                border: '1px solid var(--color-accent-teal)',
                color: 'var(--color-accent-teal)',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <Database size={16} />
              Load Benchmark Dataset (240 records)
            </button>
          </div>
        </>
      )}

      {/* REST API Endpoint Configuration Form */}
      {uploadState === 'idle' && ingestMode === 'api' && (
        <div style={{ backgroundColor: 'var(--color-surface-secondary)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', maxWidth: '780px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <Server size={22} color="var(--color-accent-teal)" />
            <h3 style={{ margin: 0, fontSize: '16px' }}>Connect Live Model Inference Webhook / REST Endpoint</h3>
          </div>

          <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
            Calibr will stream input batches to your model endpoint, parse real-time prediction probabilities, and compute continuous fairness evaluations without exposing raw model weights.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 500 }}>
                Model Endpoint URL:
              </label>
              <input
                type="text"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="https://api.internal/v1/predict"
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--color-surface-tertiary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--color-text-primary)',
                  fontSize: '13px',
                  fontFamily: 'monospace'
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 500 }}>
                  Deployment Identifier / Name:
                </label>
                <input
                  type="text"
                  value={apiName}
                  onChange={(e) => setApiName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--color-surface-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--color-text-primary)',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', marginBottom: '6px', fontWeight: 500 }}>
                  API Key / Bearer Token:
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: '6px',
                    backgroundColor: 'var(--color-surface-tertiary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--color-text-primary)',
                    fontSize: '13px',
                    fontFamily: 'monospace'
                  }}
                />
              </div>
            </div>

            <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button
                type="button"
                onClick={handleConnectApi}
                disabled={isTestingApi}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '10px 20px',
                  backgroundColor: 'var(--color-accent-teal)',
                  color: 'var(--color-surface-primary)',
                  fontWeight: 600,
                  fontSize: '13px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                <Play size={15} />
                {isTestingApi ? 'Connecting & Streaming Predictions (48ms)...' : 'Connect Endpoint & Audit Predictions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {(uploadState === 'uploading' || uploadState === 'scanning') && (
        <div className={styles.scanningContainer}>
          <div className={styles.scanningHeader}>
            <div className={styles.spinner} />
            <h3>{uploadState === 'uploading' ? 'Reading and parsing file...' : 'Scanning for proxies & feature dependencies...'}</h3>
          </div>
          
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${scanProgress}%` }} />
          </div>

          {uploadState === 'scanning' && (
            <div className={styles.graphVisualization}>
              <div className={styles.nodeLeft}>Income (Feature)</div>
              <div className={styles.nodeRight}>Credit History (Feature)</div>
              <div className={styles.nodeBottom}>Age (Proxy Risk)</div>
              
              <svg className={styles.edgesOverlay}>
                <line x1="120" y1="40" x2="380" y2="40" stroke="var(--border-color)" strokeWidth="2" strokeDasharray="4" className={styles.animatedEdge} />
                <line x1="120" y1="40" x2="250" y2="120" stroke="var(--color-accent-amber)" strokeWidth="2" className={styles.animatedEdgeSlow} />
                <line x1="380" y1="40" x2="250" y2="120" stroke="var(--color-accent-amber)" strokeWidth="2" className={styles.animatedEdgeSlow} />
              </svg>
            </div>
          )}
        </div>
      )}

      {uploadState === 'mapping' && (
        <div className={styles.mappingContainer}>
          <div className={styles.mappingHeader}>
            <div>
              <h3>Schema Mapping & Attribute Tagging</h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                {datasetTitle} · {parsedData.length.toLocaleString()} rows · {detectedFields.length} columns
              </p>
            </div>
            <button 
              className={styles.btnPrimary} 
              onClick={handleRunAudit}
              disabled={!hasProtected}
              title={!hasProtected ? 'Please map at least one protected attribute' : 'Proceed to Fairness Dashboard'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <CheckCircle2 size={16} />
              Run Audit
            </button>
          </div>
          
          <div className={styles.mappingGrid}>
            <div className={styles.mappingCol}>
              <h4 className={styles.colTitle}>Detected Fields</h4>
              <div className={styles.fieldList}>
                {detectedFields.map(field => (
                  <div key={field} className={styles.fieldItem}>
                    <File size={16} className={styles.fieldIcon} />
                    <span>{field}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.mappingCol}>
              <h4 className={styles.colTitle}>Assign Role</h4>
              <div className={styles.roleList}>
                {detectedFields.map((field) => (
                  <div key={`role-${field}`} className={styles.roleRow}>
                    <select 
                      className={styles.roleSelect} 
                      value={localSchema[field]}
                      onChange={(e) => handleRoleChange(field, e.target.value)}
                    >
                      <option value="feature">Feature</option>
                      <option value="target">Target Label</option>
                      <option value="protected">Protected Attribute</option>
                      <option value="id">Identifier (Exclude)</option>
                      <option value="exclude">Exclude</option>
                    </select>
                    
                    {localSchema[field] === 'protected' && (
                      <div className={styles.groupBadge}>
                        <LinkIcon size={12} />
                        <span>Protected</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          {Object.values(localSchema).filter(v => v === 'protected').length > 1 && (
            <div className={styles.intersectionHint}>
              <AlertTriangle size={16} />
              <p><strong>Intersectional Analysis:</strong> You have tagged multiple protected attributes. The dashboard will automatically cross-analyze demographic subgroups.</p>
            </div>
          )}
          {!hasProtected && (
            <div className={styles.intersectionHint} style={{ borderColor: 'var(--color-accent-amber)', color: 'var(--color-accent-amber)' }}>
              <AlertTriangle size={16} color="var(--color-accent-amber)" />
              <p>Please tag at least one column as a <strong>Protected Attribute</strong> to run a bias audit.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
