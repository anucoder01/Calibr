import React from 'react';
import { FairnessPulse, PulseGroup } from '../components/ui/FairnessPulse';
import { MetricCard, MetricData } from '../components/ui/MetricCard';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import styles from './DashboardView.module.css';

// Mock Data
const pulseGroups: PulseGroup[] = [
  { id: 'g1', name: 'Age: >60', score: 65 },
  { id: 'g2', name: 'Gender: Female', score: 82 },
  { id: 'g3', name: 'Race: Minority', score: 55 },
];

const metricsData: MetricData[] = [
  { id: 'spd', name: 'Statistical Parity Difference', value: -0.15, history: [-0.1, -0.12, -0.18, -0.16, -0.15], threshold: 'amber', description: 'Difference in positive outcome rates between groups.', format: 'ratio' },
  { id: 'di', name: 'Disparate Impact', value: 0.82, history: [0.88, 0.85, 0.8, 0.81, 0.82], threshold: 'green', description: 'Ratio of positive outcome rates (4/5ths rule).', format: 'ratio' },
  { id: 'eo', name: 'Equal Opportunity Difference', value: -0.05, history: [-0.02, -0.04, -0.06, -0.05, -0.05], threshold: 'green', description: 'Difference in true positive rates.', format: 'ratio' },
  { id: 'eoo', name: 'Equalized Odds Difference', value: 0.12, history: [0.08, 0.1, 0.15, 0.13, 0.12], threshold: 'amber', description: 'Max difference in TPR and FPR.', format: 'ratio' },
  { id: 'cal', name: 'Calibration Impact', value: 0.03, history: [0.01, 0.02, 0.04, 0.03, 0.03], threshold: 'green', description: 'Difference in expected vs actual outcomes.', format: 'ratio' },
  { id: 'ind', name: 'Individual Fairness', value: 88.5, history: [92, 90, 85, 87, 88.5], threshold: 'amber', description: 'Similar predictions for similar individuals.', format: 'percent' },
];

const breakdownData = [
  {
    name: 'Bias Source',
    'Data Representation': 45,
    'Proxy Features': 30,
    'Label Bias': 15,
    'Model Amplification': 10,
  }
];

export const DashboardView: React.FC = () => {
  return (
    <div className={styles.dashboardContainer}>
      {/* Top Section */}
      <div className={styles.topSection}>
        
        {/* Left: Fairness Pulse & Metrics */}
        <div className={styles.mainMetrics}>
          <div className={styles.heroGauge}>
            <FairnessPulse aggregateScore={84.2} groups={pulseGroups} size={280} />
            <div className={styles.pulseLegend}>
              {pulseGroups.map(g => (
                <div key={g.id} className={styles.legendItem}>
                  <div className={styles.legendColor} style={{ backgroundColor: g.score >= 80 ? 'var(--color-accent-teal)' : g.score >= 60 ? 'var(--color-accent-amber)' : 'var(--color-accent-red)' }} />
                  <span>{g.name}</span>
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
              <div className={styles.heatmapRowHeader}>{g.name}</div>
              {metricsData.map(m => {
                // Mock random score for each cell
                const score = (Math.random() * 0.3) - 0.15;
                const cellColor = Math.abs(score) > 0.1 ? 'rgba(229, 62, 62, 0.2)' : 'rgba(44, 158, 110, 0.2)';
                return (
                  <div key={`cell-${g.id}-${m.id}`} className={styles.heatmapCell} style={{ backgroundColor: cellColor }}>
                    <span className={styles.cellScore}>{score.toFixed(2)}</span>
                    <div className={styles.cellTooltip}>
                      <div><strong>Value:</strong> {score.toFixed(3)}</div>
                      <div><strong>Group Size:</strong> n={Math.floor(Math.random() * 1000) + 100}</div>
                      <button className={styles.investigateBtn}>Investigate</button>
                    </div>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};
