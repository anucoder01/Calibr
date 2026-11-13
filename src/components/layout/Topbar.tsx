import React from 'react';
import { useSettings } from '../../contexts/useSettings';
import { useData } from '../../contexts/useData';
import styles from './Topbar.module.css';

export const Topbar: React.FC = () => {
  const { isPlainEnglishMode, togglePlainEnglishMode } = useSettings();
  const { datasetName, fairnessResult } = useData();

  const currentScore = fairnessResult.aggregateScore;

  return (
    <header className={styles.topbar}>
      <div className={styles.modelInfo}>
        <span className={styles.modelBadge}>V 1.2.4</span>
        <span className={styles.modelName}>{datasetName}</span>
      </div>
      
      <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', paddingRight: '24px', alignItems: 'center' }}>
        <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '8px' }}>
          <span style={{ fontSize: '14px', color: isPlainEnglishMode ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)', fontWeight: isPlainEnglishMode ? 600 : 400 }}>
            Plain English Mode
          </span>
          <div 
            style={{ 
              width: '40px', 
              height: '24px', 
              backgroundColor: isPlainEnglishMode ? 'var(--color-accent-teal)' : 'var(--color-surface-tertiary)', 
              borderRadius: '12px',
              position: 'relative',
              transition: 'background-color 0.2s'
            }}
          >
            <div 
              style={{
                width: '18px',
                height: '18px',
                backgroundColor: '#ffffff',
                borderRadius: '50%',
                position: 'absolute',
                top: '3px',
                left: isPlainEnglishMode ? '19px' : '3px',
                transition: 'left 0.2s'
              }}
            />
          </div>
          <input 
            type="checkbox" 
            checked={isPlainEnglishMode} 
            onChange={togglePlainEnglishMode} 
            style={{ display: 'none' }} 
          />
        </label>
      </div>

      <div className={styles.aggregateScore}>
        <span className={styles.scoreLabel}>Aggregate Fairness Score</span>
        <span className={styles.scoreValue} style={{ color: currentScore >= 80 ? 'var(--color-accent-teal)' : currentScore >= 60 ? 'var(--color-accent-amber)' : 'var(--color-accent-red)' }}>
          {currentScore.toFixed(1)}
        </span>
      </div>
    </header>
  );
};
