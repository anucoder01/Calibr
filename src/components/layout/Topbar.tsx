import React from 'react';
import { useSettings } from '../../contexts/SettingsContext';
import styles from './Topbar.module.css';

export const Topbar: React.FC = () => {
  const { isPlainEnglishMode, togglePlainEnglishMode } = useSettings();

  return (
    <header className={styles.topbar}>
      <div className={styles.modelInfo}>
        <span className={styles.modelBadge}>V 1.2.4</span>
        <span className={styles.modelName}>Credit Scoring Model (Prod)</span>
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
        <span className={styles.scoreValue}>84.2</span>
      </div>
    </header>
  );
};
