import React from 'react';
import styles from './Topbar.module.css';

export const Topbar: React.FC = () => {
  return (
    <header className={styles.topbar}>
      <div className={styles.modelInfo}>
        <span className={styles.modelBadge}>V 1.2.4</span>
        <span className={styles.modelName}>Credit Scoring Model (Prod)</span>
      </div>
      <div className={styles.aggregateScore}>
        <span className={styles.scoreLabel}>Aggregate Fairness Score</span>
        <span className={styles.scoreValue}>84.2</span>
      </div>
    </header>
  );
};
