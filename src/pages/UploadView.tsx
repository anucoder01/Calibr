import React, { useState, useEffect } from 'react';
import { UploadCloud, File, CheckCircle2, Link as LinkIcon, AlertTriangle } from 'lucide-react';
import styles from './UploadView.module.css';

type UploadState = 'idle' | 'uploading' | 'scanning' | 'mapping';

export const UploadView: React.FC = () => {
  const [uploadState, setUploadState] = useState<UploadState>('idle');
  const [scanProgress, setScanProgress] = useState(0);

  // Mock schema mapping
  const detectedFields = ['client_id', 'income', 'age', 'gender', 'loan_amount', 'credit_history', 'default_status'];
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    startUploadFlow();
  };

  const startUploadFlow = () => {
    setUploadState('uploading');
    setTimeout(() => {
      setUploadState('scanning');
    }, 1000);
  };

  useEffect(() => {
    if (uploadState === 'scanning') {
      let prog = 0;
      const interval = setInterval(() => {
        prog += 5;
        setScanProgress(prog);
        if (prog >= 100) {
          clearInterval(interval);
          setTimeout(() => setUploadState('mapping'), 500);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [uploadState]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Data & Model Ingestion</h2>
        <p className={styles.subtitle}>Upload your dataset (CSV/Parquet) or model artifact (Pickle/ONNX) to begin bias analysis.</p>
      </div>

      {uploadState === 'idle' && (
        <div 
          className={styles.dropzone}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={startUploadFlow}
        >
          <div className={styles.dropContent}>
            <UploadCloud size={48} className={styles.uploadIcon} />
            <h3 className={styles.dropTitle}>Drag & Drop files here</h3>
            <p className={styles.dropSubtitle}>or click to browse local files</p>
            <div className={styles.acceptedFormats}>
              <span className={styles.formatBadge}>.csv</span>
              <span className={styles.formatBadge}>.parquet</span>
              <span className={styles.formatBadge}>.pkl</span>
              <span className={styles.formatBadge}>.onnx</span>
            </div>
          </div>
        </div>
      )}

      {(uploadState === 'uploading' || uploadState === 'scanning') && (
        <div className={styles.scanningContainer}>
          <div className={styles.scanningHeader}>
            <div className={styles.spinner} />
            <h3>{uploadState === 'uploading' ? 'Uploading files...' : 'Scanning for proxies...'}</h3>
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
            <button className={styles.btnPrimary} onClick={() => alert('Audit started!')}>Run Audit</button>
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
                {detectedFields.map((field, idx) => (
                  <div key={`role-${field}`} className={styles.roleRow}>
                    <select className={styles.roleSelect} defaultValue={
                      field === 'default_status' ? 'target' : 
                      field === 'client_id' ? 'id' :
                      (field === 'age' || field === 'gender') ? 'protected' : 'feature'
                    }>
                      <option value="feature">Feature</option>
                      <option value="target">Target Label</option>
                      <option value="protected">Protected Attribute</option>
                      <option value="id">Identifier (Exclude)</option>
                      <option value="exclude">Exclude</option>
                    </select>
                    
                    {(field === 'age' || field === 'gender') && (
                      <div className={styles.groupBadge}>
                        <LinkIcon size={12} />
                        <span>Group: {field}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className={styles.intersectionHint}>
            <AlertTriangle size={16} />
            <p><strong>Intersectional Analysis:</strong> You have tagged multiple protected attributes. The dashboard will automatically analyze subgroups (e.g., Age + Gender).</p>
          </div>
        </div>
      )}
    </div>
  );
};
