import React, { useState, useEffect } from 'react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';
import { HelpCircle } from 'lucide-react';
import { useSettings } from '../../contexts/useSettings';
import styles from './MetricCard.module.css';

export interface MetricData {
  id: string;
  name: string;
  value: number;
  history: number[]; // Last 5 versions
  threshold: 'green' | 'amber' | 'red';
  description: string;
  format?: 'percent' | 'number' | 'ratio';
  plainEnglishName?: string;
  plainEnglishDescription?: string;
  available?: boolean;
}

interface MetricCardProps {
  metric: MetricData;
}

export const MetricCard: React.FC<MetricCardProps> = ({ metric }) => {
  const [animatedValue, setAnimatedValue] = useState(0);
  const { isPlainEnglishMode } = useSettings();

  useEffect(() => {
    // Simple count up animation
    let start = 0;
    const duration = 1000;
    const increment = metric.value / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      const isComplete = metric.value >= 0 ? start >= metric.value : start <= metric.value;
      if (isComplete) {
        setAnimatedValue(metric.value);
        clearInterval(timer);
      } else {
        setAnimatedValue(start);
      }
    }, 16);

    return () => clearInterval(timer);
  }, [metric.value]);

  const chartData = metric.history.map((val, i) => ({ index: i, value: val }));
  
  const getThresholdColor = (status: string) => {
    if (status === 'green') return 'var(--color-accent-teal)';
    if (status === 'amber') return 'var(--color-accent-amber)';
    return 'var(--color-accent-red)';
  };

  const formatValue = (val: number) => {
    if (metric.format === 'percent') return `${val.toFixed(1)}%`;
    if (metric.format === 'ratio') return val.toFixed(3);
    return val.toFixed(2);
  };

  const displayName = isPlainEnglishMode && metric.plainEnglishName ? metric.plainEnglishName : metric.name;
  const displayDescription = isPlainEnglishMode && metric.plainEnglishDescription ? metric.plainEnglishDescription : metric.description;

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title} style={{ color: isPlainEnglishMode ? 'var(--color-accent-teal)' : 'inherit' }}>
          {displayName}
        </h3>
        <div className={styles.tooltipWrapper}>
          <HelpCircle size={14} className={styles.helpIcon} />
          <div className={styles.tooltip}>{displayDescription}</div>
        </div>
      </div>
      
      <div className={styles.body}>
        <div className={styles.valueContainer}>
          <div 
            className={styles.thresholdDot} 
            style={{ backgroundColor: getThresholdColor(metric.available === false ? 'amber' : metric.threshold) }}
          />
          <span className={styles.value}>{metric.available === false ? 'N/A' : formatValue(animatedValue)}</span>
        </div>
        
        <div className={styles.sparklineContainer}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <YAxis domain={['auto', 'auto']} hide />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="var(--color-text-secondary)" 
                strokeWidth={2} 
                dot={false}
                isAnimationActive={true}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
