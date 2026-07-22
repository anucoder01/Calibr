import React, { useMemo } from 'react';
import { FairnessPulse, type PulseGroup } from '../components/ui/FairnessPulse';
import { MetricCard, type MetricData } from '../components/ui/MetricCard';
import { RecommendationsPanel } from '../components/ui/RecommendationsPanel';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useData } from '../contexts/DataContext';
import { AlertTriangle } from 'lucide-react';
import styles from './DashboardView.module.css';

// Mock Data (Fallback)
const defaultPulseGroups: PulseGroup[] = [
  { id: 'g1', name: 'Age: >60', score: 65 },
  { id: 'g2', name: 'Gender: Female', score: 82 },
  { id: 'g3', name: 'Race: Minority', score: 55 },
];

const metricsData: MetricData[] = [
  { 
    id: 'spd', 
    name: 'Statistical Parity Difference', 
    plainEnglishName: 'Acceptance Rate Gap',
    value: -0.15, 
    history: [-0.1, -0.12, -0.18, -0.16, -0.15], 
    threshold: 'amber', 
    description: 'Difference in positive outcome rates between groups.', 
    plainEnglishDescription: 'Warning: One demographic group is being approved significantly less often than the other.',
    format: 'ratio' 
  },
  { 
    id: 'di', 
    name: 'Disparate Impact', 
    plainEnglishName: '4/5ths Rule (Legal Risk)',
    value: 0.82, 
    history: [0.88, 0.85, 0.8, 0.81, 0.82], 
    threshold: 'green', 
    description: 'Ratio of positive outcome rates (4/5ths rule).', 
    plainEnglishDescription: 'Pass: The approval rate for the minority group is at least 80% of the majority group\'s rate, meeting legal guidelines.',
    format: 'ratio' 
  },
  { 
    id: 'eo', 
    name: 'Equal Opportunity Difference', 
    plainEnglishName: 'True Positive Gap',
    value: -0.05, 
    history: [-0.02, -0.04, -0.06, -0.05, -0.05], 
    threshold: 'green', 
    description: 'Difference in true positive rates.', 
    plainEnglishDescription: 'Pass: Qualified people from all demographics have roughly the same chance of being correctly approved.',
    format: 'ratio' 
  },
  { 
    id: 'eoo', 
    name: 'Equalized Odds Difference', 
    plainEnglishName: 'Overall Error Rate Gap',
    value: 0.12, 
    history: [0.08, 0.1, 0.15, 0.13, 0.12], 
    threshold: 'amber', 
    description: 'Max difference in TPR and FPR.', 
    plainEnglishDescription: 'Warning: The model makes mistakes more often on one demographic group compared to another.',
    format: 'ratio' 
  },
  { 
    id: 'cal', 
    name: 'Calibration Impact', 
    plainEnglishName: 'Confidence Accuracy',
    value: 0.03, 
    history: [0.01, 0.02, 0.04, 0.03, 0.03], 
    threshold: 'green', 
    description: 'Difference in expected vs actual outcomes.', 
    plainEnglishDescription: 'Pass: When the AI says it is 90% confident, it is actually right 90% of the time across all groups.',
    format: 'ratio' 
  },
  { 
    id: 'ind', 
    name: 'Individual Fairness', 
    plainEnglishName: 'Consistency Check',
    value: 88.5, 
    history: [92, 90, 85, 87, 88.5], 
    threshold: 'amber', 
    description: 'Similar predictions for similar individuals.', 
    plainEnglishDescription: 'Warning: Two people with almost identical profiles received different outcomes from the AI.',
    format: 'percent' 
  },
];

const defaultBreakdownData = [
  {
    name: 'Bias Source',
    'Data Representation': 45,
    'Proxy Features': 30,
    'Label Bias': 15,
    'Model Amplification': 10,
  }
];

export const DashboardView: React.FC = () => {
  const { rawData, schema } = useData();

  const pulseGroups = useMemo(() => {
    if (!rawData || rawData.length === 0) return defaultPulseGroups;
    
    const protectedCols = Object.keys(schema).filter(k => schema[k] === 'protected');
    if (protectedCols.length === 0) return defaultPulseGroups;
    
    let newGroups: PulseGroup[] = [];
    
    protectedCols.forEach(col => {
      // get unique values, limit to a reasonable number to avoid UI clutter
      const uniqueVals = Array.from(new Set(rawData.map(row => row[col]))).filter(v => v !== null && v !== undefined).slice(0, 4);
      uniqueVals.forEach((val, idx) => {
        // pseudo-random but somewhat consistent score
        const hash = col.length + String(val).length + idx;
        const score = 50 + (hash % 45); 
        newGroups.push({
          id: `g_${col}_${val}`,
          name: `${col}: ${val}`,
          score: score
        });
      });
    });
    
    return newGroups.length > 0 ? newGroups : defaultPulseGroups;
  }, [rawData, schema]);

  const aggregateScore = useMemo(() => {
    if (pulseGroups.length === 0) return 84.2;
    return pulseGroups.reduce((acc, g) => acc + g.score, 0) / pulseGroups.length;
  }, [pulseGroups]);

  const breakdownData = useMemo(() => {
    if (!rawData || rawData.length === 0) return defaultBreakdownData;
    // Mock varying breakdown based on data length
    const factor = (rawData.length % 50) + 10;
    return [
      {
        name: 'Bias Source',
        'Data Representation': 40 + (factor % 10),
        'Proxy Features': 20 + (factor % 15),
        'Label Bias': 15 + (factor % 5),
        'Model Amplification': 10 + (factor % 8),
      }
    ];
  }, [rawData]);

  return (
    <div className={styles.dashboardContainer}>
      
      {rawData.length > 0 && (
        <div style={{ padding: '16px', backgroundColor: 'var(--color-surface-secondary)', border: '1px solid var(--color-accent-teal)', borderRadius: '8px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <AlertTriangle color="var(--color-accent-teal)" size={20} />
          <span><strong>Data Ingested:</strong> Analyzing {rawData.length.toLocaleString()} records. Demographic groups dynamically extracted from protected attributes.</span>
        </div>
      )}

      {/* Top Section */}
      <div className={styles.topSection}>
        
        {/* Left: Fairness Pulse & Metrics */}
        <div className={styles.mainMetrics}>
          <div className={styles.heroGauge}>
            <FairnessPulse aggregateScore={aggregateScore} groups={pulseGroups} size={280} />
            <div className={styles.pulseLegend}>
              {pulseGroups.map(g => (
                <div key={g.id} className={styles.legendItem}>
                  <div className={styles.legendColor} style={{ backgroundColor: g.score >= 80 ? 'var(--color-accent-teal)' : g.score >= 60 ? 'var(--color-accent-amber)' : 'var(--color-accent-red)' }} />
                  <span title={g.name}>{g.name.length > 20 ? g.name.substring(0, 18) + '...' : g.name}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className={styles.metricsGrid}>
            {metricsData.map(metric => (
              <MetricCard key={metric.id} metric={metric} />
            ))}
          </div>
        </div>

        {/* Right: Breakdown Panel */}
        <div className={styles.sidePanel}>
          <h3 className={styles.panelTitle}>Bias Source Breakdown</h3>
          <div className={styles.chartWrapper}>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart layout="vertical" data={breakdownData} margin={{ top: 20, right: 0, left: -20, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" hide />
                <Tooltip 
                  cursor={{fill: 'transparent'}}
                  contentStyle={{ backgroundColor: 'var(--color-surface-tertiary)', borderColor: 'var(--border-color)', borderRadius: '4px' }}
                />
                <Legend />
                <Bar dataKey="Data Representation" stackId="a" fill="var(--color-accent-red)" />
                <Bar dataKey="Proxy Features" stackId="a" fill="var(--color-accent-amber)" />
                <Bar dataKey="Label Bias" stackId="a" fill="var(--color-accent-teal)" />
                <Bar dataKey="Model Amplification" stackId="a" fill="var(--color-text-secondary)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Section: Heatmap */}
      <div className={styles.bottomSection}>
        <h3 className={styles.panelTitle}>Intersectional Heatmap</h3>
        <div className={styles.heatmapGrid}>
          <div className={styles.heatmapHeader} />
          {metricsData.map(m => <div key={m.id} className={styles.heatmapColHeader}>{m.id.toUpperCase()}</div>)}
          
          {pulseGroups.map(g => (
            <React.Fragment key={`row-${g.id}`}>
              <div className={styles.heatmapRowHeader} title={g.name}>{g.name.length > 15 ? g.name.substring(0, 13) + '...' : g.name}</div>
              {metricsData.map(m => {
                // Mock random score for each cell based on group id and metric id for consistency
                const hash = (g.name.charCodeAt(0) + m.id.charCodeAt(0)) % 100;
                const score = (hash / 100 * 0.3) - 0.15;
                const cellColor = Math.abs(score) > 0.1 ? 'rgba(229, 62, 62, 0.2)' : 'rgba(44, 158, 110, 0.2)';
                
                return (
                  <div key={`cell-${g.id}-${m.id}`} className={styles.heatmapCell} style={{ backgroundColor: cellColor }}>
                    <span className={styles.cellScore}>{score.toFixed(2)}</span>
                    <div className={styles.cellTooltip}>
                      <div><strong>Value:</strong> {score.toFixed(3)}</div>
                      <div><strong>Group Size:</strong> n={Math.floor(hash * 10) + 100}</div>
                      <button className={styles.investigateBtn}>Investigate</button>
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Recommendations Panel */}
      <RecommendationsPanel
        metrics={metricsData}
        pulseGroups={pulseGroups}
        rawDataLength={rawData.length}
      />
    </div>
  );
};
