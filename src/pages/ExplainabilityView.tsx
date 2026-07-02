import React, { useState } from 'react';
import { VegaLite } from 'react-vega';
import { AlertTriangle, Info } from 'lucide-react';
import styles from './ExplainabilityView.module.css';

// Mock data for SHAP Beeswarm
// In reality, this would be thousands of points. We'll use a representative sample.
const shapData = [
  { feature: 'Income', shap_value: 2.5, feature_value: 80000, id: 1 },
  { feature: 'Income', shap_value: -1.2, feature_value: 45000, id: 2 },
  { feature: 'Age', shap_value: 0.8, feature_value: 35, id: 1 },
  { feature: 'Age', shap_value: -0.5, feature_value: 65, id: 2 },
  { feature: 'Credit History', shap_value: 1.5, feature_value: 5, id: 1 },
  { feature: 'Credit History', shap_value: -2.1, feature_value: 1, id: 2 },
  { feature: 'Debt Ratio', shap_value: -0.9, feature_value: 0.5, id: 1 },
  { feature: 'Debt Ratio', shap_value: 1.1, feature_value: 0.2, id: 2 },
];

const beeswarmSpec: any = {
  $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
  description: 'SHAP Beeswarm Plot',
  data: { name: 'table' },
  width: 'container',
  height: 400,
  background: 'transparent',
  mark: { type: 'circle', size: 60, opacity: 0.7, stroke: 'var(--color-surface-primary)', strokeWidth: 1 },
  encoding: {
    y: { field: 'feature', type: 'nominal', title: null, axis: { labelColor: '#FFFFFF', grid: false } },
    x: { field: 'shap_value', type: 'quantitative', title: 'SHAP Value (impact on model output)', axis: { labelColor: '#FFFFFF', titleColor: '#FFFFFF', gridColor: '#2D3748' } },
    color: {
      field: 'feature_value',
      type: 'quantitative',
      scale: { scheme: 'redblue', reverse: true }, // Red high, blue low
      legend: { title: 'Feature Value', titleColor: '#FFFFFF', labelColor: '#FFFFFF' }
    },
    tooltip: [
      { field: 'feature', type: 'nominal', title: 'Feature' },
      { field: 'feature_value', type: 'quantitative', title: 'Value' },
      { field: 'shap_value', type: 'quantitative', title: 'SHAP Value' }
    ]
  },
  config: {
    view: { stroke: 'transparent' },
    axis: { domainColor: '#2D3748', tickColor: '#2D3748' }
  }
};

const counterfactuals = [
  { feature: 'Income', current: '$45,000', required: '>$52,000', isProtected: false },
  { feature: 'Debt Ratio', current: '0.45', required: '<0.35', isProtected: false },
  { feature: 'Age', current: '65', required: '<55', isProtected: true },
];

export const ExplainabilityView: React.FC = () => {
  const [selectedPointId, setSelectedPointId] = useState<number | null>(2);

  const handlePointClick = (name: string, value: any) => {
    // In a real app, value would contain the datum. We mock it here.
    if (value && value.id) {
      setSelectedPointId(value.id);
    }
  };

  return (
    <div className={styles.container}>
      {/* Top LLM Summary Card */}
      <div className={styles.summaryCard}>
        <div className={styles.summaryHeader}>
          <Info size={20} className={styles.infoIcon} />
          <h2 className={styles.summaryTitle}>AI Audit Summary</h2>
        </div>
        <p className={styles.summaryText}>
          The model demonstrates a strong reliance on <strong>Income</strong> and <strong>Credit History</strong>, which is expected. However, we have detected a secondary dependency on <strong>Age</strong> that disproportionately lowers the approval probability for applicants over 60 <a href="#shap-plot" className={styles.citation}>[1]</a>. This suggests potential proxy bias where Age might be correlating with lower recent credit activity.
        </p>
      </div>

      <div className={styles.splitCanvas}>
        {/* Left: SHAP Plot and Counterfactuals */}
        <div className={styles.leftPane}>
          <div className={styles.panel} id="shap-plot">
            <h3 className={styles.panelTitle}>Global Feature Importance (SHAP)</h3>
            <div className={styles.chartWrapper}>
              <VegaLite 
                spec={beeswarmSpec} 
                data={{ table: shapData }} 
                actions={false}
                // Mock interaction due to react-vega event limitations without full datum setup
                onNewView={(view) => {
                  view.addEventListener('click', () => setSelectedPointId(Math.random() > 0.5 ? 1 : 2));
                }}
              />
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>What would change this prediction?</h3>
            <p className={styles.subtitle}>Minimal feature flips required to change the outcome for the selected individual.</p>
            <div className={styles.tableWrapper}>
              <table className={styles.cfTable}>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Current Value</th>
                    <th>Required Value</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {counterfactuals.map((cf, idx) => (
                    <tr key={idx} className={cf.isProtected ? styles.protectedRow : ''}>
                      <td>{cf.feature}</td>
                      <td>{cf.current}</td>
                      <td className={styles.requiredCell}>{cf.required}</td>
                      <td>
                        {cf.isProtected && (
                          <div className={styles.warningBadge}>
                            <AlertTriangle size={14} />
                            <span>Potential discriminatory pathway</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Individual LIME Explanation */}
        <div className={styles.rightPane}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Local Explanation (LIME)</h3>
            {selectedPointId ? (
              <div className={styles.limeContent}>
                <div className={styles.individualHeader}>
                  <div className={styles.idBadge}>ID: {selectedPointId}</div>
                  <div className={styles.outcomeBadge + ' ' + (selectedPointId === 1 ? styles.approved : styles.rejected)}>
                    {selectedPointId === 1 ? 'Approved' : 'Rejected'}
                  </div>
                </div>
                
                <p className={styles.limeDesc}>
                  Local model approximation shows the following feature contributions for this specific prediction:
                </p>

                <div className={styles.limeBarChart}>
                  {/* Mocked LIME bars */}
                  {[
                    { name: 'Income < 50k', val: -0.15, color: 'var(--color-accent-red)' },
                    { name: 'Credit History < 2', val: -0.22, color: 'var(--color-accent-red)' },
                    { name: 'Age > 60', val: -0.08, color: 'var(--color-accent-red)' },
                    { name: 'Debt Ratio < 0.5', val: 0.05, color: 'var(--color-accent-teal)' },
                  ].map((bar, i) => (
                    <div key={i} className={styles.limeBarRow}>
                      <span className={styles.limeBarLabel}>{bar.name}</span>
                      <div className={styles.limeBarTrack}>
                        <div 
                          className={styles.limeBarFill} 
                          style={{ 
                            width: `${Math.abs(bar.val) * 300}%`,
                            backgroundColor: bar.color,
                            marginLeft: bar.val < 0 ? 'auto' : 0,
                            marginRight: bar.val > 0 ? 'auto' : 0,
                          }}
                        />
                      </div>
                      <span className={styles.limeBarValue}>{bar.val.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className={styles.emptyState}>
                Select a point on the SHAP plot to view individual explanation.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
