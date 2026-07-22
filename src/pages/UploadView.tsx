import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, File, CheckCircle2, Link as LinkIcon, AlertTriangle } from 'lucide-react';
import Papa from 'papaparse';
import { useData, type RoleMapping } from '../contexts/DataContext';
import styles from './UploadView.module.css';

type UploadState = 'idle' | 'uploading' | 'scanning' | 'mapping';

export const UploadView: React.FC = () => {
  const navigate = useNavigate();
  const { setUploadedData } = useData();
  
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [scanProgress, setScanProgress] = useState(0);
  
  const [detectedFields, setDetectedFields] = useState<string[]>([]);
  const [parsedData, setParsedData] = useState<any[]>([]);
  const [localSchema, setLocalSchema] = useState<RoleMapping>({});
  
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
            } else if (lower.includes('status') || lower.includes('label') || lower.includes('target')) {
              defaultMapping[field] = 'target';
            } else if (lower.includes('gender') || lower.includes('race') || lower.includes('age') || lower.includes('sex') || lower.includes('ethnicity')) {
              defaultMapping[field] = 'protected';
            } else {
              defaultMapping[field] = 'feature';
            }
          });
          setLocalSchema(defaultMapping);
        }
        
        // Simulate scanning delay
        setTimeout(() => setUploadState('scanning'), 800);
      },
      error: (err) => {
        console.error('Error parsing file:', err);
        setUploadState('idle');
        alert('Failed to parse file.');
      }
    });
  };

  const handleRoleChange = (field: string, role: string) => {
    setLocalSchema(prev => ({
      ...prev,
      [field]: role as any
    }));
  };

  const handleRunAudit = () => {
    // Save to global context
    setUploadedData(parsedData, detectedFields, localSchema);
    // Navigate to dashboard
    navigate('/');
  };

  useEffect(() => {
    if (uploadState === 'scanning') {
      let prog = 0;
      const interval = setInterval(() => {
        prog += 8; // slightly faster than before
        setScanProgress(Math.min(prog, 100));
        if (prog >= 100) {
          clearInterval(interval);
          setTimeout(() => setUploadState('mapping'), 500);
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [uploadState]);

  const hasProtected = Object.values(localSchema).includes('protected');

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Data & Model Ingestion</h2>
        <p className={styles.subtitle}>Upload your dataset (CSV) to begin bias analysis.</p>
      </div>

      {uploadState === 'idle' && (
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
      )}

      {(uploadState === 'uploading' || uploadState === 'scanning') && (
        <div className={styles.scanningContainer}>
          <div className={styles.scanningHeader}>
            <div className={styles.spinner} />
            <h3>{uploadState === 'uploading' ? 'Reading and parsing file...' : 'Scanning for proxies...'}</h3>
          </div>
          
          <div className={styles.progressBar}>
            <div className={styles.progressFill} style={{ width: `${scanProgress}%` }} />
          </div>

          {uploadState === 'scanning' && (
            <div className={styles.graphVisualization}>
              {/* Mock dependency graph visualization drawing edges */}
              <div className={styles.nodeLeft}>Income</div>
              <div className={styles.nodeRight}>Credit History</div>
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
            <h3>Schema Mapping & Attribute Tagging</h3>
            <button 
              className={styles.btnPrimary} 
              onClick={handleRunAudit}
              disabled={!hasProtected}
              title={!hasProtected ? 'Please map at least one protected attribute' : ''}
            >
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
              <p><strong>Intersectional Analysis:</strong> You have tagged multiple protected attributes. The dashboard will automatically analyze subgroups.</p>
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
