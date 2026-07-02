import React, { useEffect, useState } from 'react';
import styles from './FairnessPulse.module.css';

export interface PulseGroup {
  id: string;
  name: string;
  score: number; // 0-100
}

interface FairnessPulseProps {
  aggregateScore: number;
  groups: PulseGroup[];
  size?: number;
  isComputing?: boolean;
}

export const FairnessPulse: React.FC<FairnessPulseProps> = ({
  aggregateScore,
  groups,
  size = 240,
  isComputing = false,
}) => {
  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedGroups, setAnimatedGroups] = useState<PulseGroup[]>(groups.map(g => ({ ...g, score: 0 })));

  useEffect(() => {
    // Animate from 0 to value on mount or change
    setAnimatedScore(aggregateScore);
    setAnimatedGroups(groups);
  }, [aggregateScore, groups]);

  const center = size / 2;
  const strokeWidth = Math.max(4, 16 - groups.length * 2);
  const baseRadius = center - strokeWidth * 2;
  
  const getColor = (score: number) => {
    if (score >= 80) return 'var(--color-accent-teal)';
    if (score >= 60) return 'var(--color-accent-amber)';
    return 'var(--color-accent-red)';
  };

  return (
    <div className={`${styles.pulseContainer} ${isComputing ? 'animate-spin-slow' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Background track circles */}
        {groups.map((_, index) => {
          const r = baseRadius - index * (strokeWidth + 4);
          return (
            <circle
              key={`bg-${index}`}
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke="var(--color-surface-tertiary)"
              strokeWidth={strokeWidth}
            />
          );
        })}

        {/* Foreground value arcs */}
        {animatedGroups.map((group, index) => {
          const r = baseRadius - index * (strokeWidth + 4);
          const circumference = 2 * Math.PI * r;
          const strokeDashoffset = circumference - (group.score / 100) * circumference;
          
          return (
            <circle
              key={`fg-${group.id}`}
              cx={center}
              cy={center}
              r={r}
              fill="none"
              stroke={getColor(group.score)}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              className={styles.animatedArc}
              style={{ transformOrigin: 'center', transform: 'rotate(-90deg)' }}
            />
          );
        })}
      </svg>
      <div className={styles.centerScore}>
        <span className={styles.scoreValue} style={{ color: getColor(animatedScore) }}>
          {animatedScore.toFixed(1)}
        </span>
        <span className={styles.scoreLabel}>Overall</span>
      </div>
    </div>
  );
};
