import React, { useState } from 'react';
import { FairnessPulse } from '../components/ui/FairnessPulse';
import { MetricCard } from '../components/ui/MetricCard';
import { RecommendationsPanel } from '../components/ui/RecommendationsPanel';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useData } from '../contexts/useData';
import { ShieldAlert, CheckCircle2, ChevronRight } from 'lucide-react';
import styles from './DashboardView.module.css';

export const DashboardView: React.FC = () => {
  const { rawData, datasetName, fairnessResult } = useData();
  const [showProxyModal, setShowProxyModal] = useState(false);

  const {
    pulseGroups,
    metrics,
    aggregateScore,
    biasBreakdown,
    cohorts,
    proxyCorrelations,
    overallSelectionRate,
    targetColumn
  } = fairnessResult;

  const highRiskProxies = proxyCorrelations.filter(p => p.riskLevel === 'High');

  return (
    <div className={styles.dashboardContainer}>
      
      {/* Top Notification Banner */}
      <div style={{
        padding: '16px 20px',
        backgroundColor: 'var(--color-surface-secondary)',
        border: '1px solid var(--border-color)',
        borderLeft: '4px solid var(--color-accent-teal)',
        borderRadius: '8px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <CheckCircle2 color="var(--color-accent-teal)" size={20} />
          <div>
            <span style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Live Audit Active: </span>
            <span style={{ color: 'var(--color-text-secondary)', fontSize: '14px' }}>
              {datasetName} · {rawData.length.toLocaleString()} records · Target: <strong>{targetColumn || 'Auto-Detected'}</strong> (Base Approval: {(overallSelectionRate * 100).toFixed(1)}%)
            </span>
          </div>
        </div>

        {highRiskProxies.length > 0 && (
          <button
            onClick={() => setShowProxyModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              backgroundColor: 'rgba(229, 62, 62, 0.15)',
              border: '1px solid var(--color-accent-red)',
              borderRadius: '6px',
              color: 'var(--color-accent-red)',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            <ShieldAlert size={14} />
            {highRiskProxies.length} High-Risk Proxy Features Detected
          </button>
        )}
      </div>

      {/* Top Section */}
      <div className={styles.topSection}>
        
        {/* Left: Fairness Pulse & Metrics */}
        <div className={styles.mainMetrics}>
          <div className={styles.heroGauge}>
            <FairnessPulse aggregateScore={aggregateScore} groups={pulseGroups} size={280} />
            <div className={styles.pulseLegend}>
              {pulseGroups.map(g => (
                <div key={g.id} className={styles.legendItem}>
                  <div 
                    className={styles.legendColor} 
                    style={{ backgroundColor: g.score >= 80 ? 'var(--color-accent-teal)' : g.score >= 60 ? 'var(--color-accent-amber)' : 'var(--color-accent-red)' }} 
                  />
                  <span title={g.name}>{g.name.length > 20 ? g.name.substring(0, 18) + '...' : g.name}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className={styles.metricsGrid}>
            {metrics.map(metric => (
              <MetricCard key={metric.id} metric={metric} />
            ))}
          </div>
        </div>

        {/* Right: Breakdown Panel & Proxy Summary */}
        <div className={styles.sidePanel}>
          <h3 className={styles.panelTitle}>Empirical Bias Source Decomposition</h3>
          <p style={{ margin: '0 0 12px 0', fontSize: '12px', color: 'var(--color-text-secondary)' }}>
            Calculated mathematical breakdown of disparity factors
          </p>
          <div className={styles.chartWrapper}>
            <ResponsiveContainer width="100%" height={120}>
              <BarChart layout="vertical" data={biasBreakdown} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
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

          {/* Proxy Feature Risk Snippet */}
          <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '13px', fontWeight: 600 }}>Detected Proxy Correlations</span>
              <button 
                onClick={() => setShowProxyModal(true)}
                style={{ background: 'none', border: 'none', color: 'var(--color-accent-teal)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
              >
                Inspect All <ChevronRight size={14} />
              </button>
            </div>
            
            {proxyCorrelations.slice(0, 3).map((pc, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: '12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ color: 'var(--color-text-secondary)' }}>
                  <strong>{pc.feature}</strong> ↔ {pc.protectedAttribute}
                </span>
                <span style={{
                  fontWeight: 600,
                  color: pc.riskLevel === 'High' ? 'var(--color-accent-red)' : pc.riskLevel === 'Medium' ? 'var(--color-accent-amber)' : 'var(--color-accent-teal)'
                }}>
                  r = {pc.correlation.toFixed(2)} ({pc.riskLevel})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Section: Real Calculated Intersectional Demographic Heatmap */}
      <div className={styles.bottomSection}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 className={styles.panelTitle}>Intersectional Demographic Cohort Heatmap</h3>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
              Actual positive approval rates $P(Y=1 | A=a)$ and disparity deltas computed from dataset rows.
            </p>
          </div>
        </div>

        <div className={styles.heatmapGrid}>
          <div className={styles.heatmapHeader}>Demographic Cohort</div>
          <div className={styles.heatmapColHeader}>SAMPLE (N)</div>
          <div className={styles.heatmapColHeader}>FAVORABLE (Y=1)</div>
          <div className={styles.heatmapColHeader}>SELECTION RATE</div>
          <div className={styles.heatmapColHeader}>EEOC RATIO (DI)</div>
          <div className={styles.heatmapColHeader}>FAIRNESS SCORE</div>
          
          {cohorts.map(cohort => {
            const diRatio = overallSelectionRate > 0 ? (cohort.selectionRate / overallSelectionRate) : 1;
            const isFailingEEOC = diRatio < 0.80;
            const scoreColor = cohort.fairnessScore >= 80 ? 'rgba(44, 158, 110, 0.2)' : cohort.fairnessScore >= 60 ? 'rgba(246, 173, 85, 0.2)' : 'rgba(229, 62, 62, 0.2)';

            return (
              <React.Fragment key={cohort.id}>
                <div className={styles.heatmapRowHeader} title={`${cohort.attribute}: ${cohort.value}`}>
                  {cohort.attribute}: <strong>{cohort.value}</strong>
                </div>

                <div className={styles.heatmapCell} style={{ backgroundColor: 'var(--color-surface-secondary)' }}>
                  <span className={styles.cellScore}>n = {cohort.totalCount}</span>
                </div>

                <div className={styles.heatmapCell} style={{ backgroundColor: 'var(--color-surface-secondary)' }}>
                  <span className={styles.cellScore}>{cohort.positiveCount}</span>
                </div>

                <div className={styles.heatmapCell} style={{ backgroundColor: isFailingEEOC ? 'rgba(229, 62, 62, 0.15)' : 'rgba(44, 158, 110, 0.15)' }}>
                  <span className={styles.cellScore}>{(cohort.selectionRate * 100).toFixed(1)}%</span>
                </div>

                <div className={styles.heatmapCell} style={{ backgroundColor: isFailingEEOC ? 'rgba(229, 62, 62, 0.2)' : 'rgba(44, 158, 110, 0.2)' }}>
                  <span className={styles.cellScore} style={{ fontWeight: 700, color: isFailingEEOC ? 'var(--color-accent-red)' : 'var(--color-accent-teal)' }}>
                    {diRatio.toFixed(2)} {isFailingEEOC ? '(!)' : ''}
                  </span>
                  <div className={styles.cellTooltip}>
                    <div><strong>EEOC 4/5ths Rule:</strong> {isFailingEEOC ? 'VIOLATION (<0.80)' : 'COMPLIANT (≥0.80)'}</div>
                    <div><strong>Cohort Selection Rate:</strong> {(cohort.selectionRate * 100).toFixed(1)}%</div>
                    <div><strong>Overall Base Rate:</strong> {(overallSelectionRate * 100).toFixed(1)}%</div>
                  </div>
                </div>

                <div className={styles.heatmapCell} style={{ backgroundColor: scoreColor }}>
                  <span className={styles.cellScore} style={{ fontWeight: 700 }}>
                    {cohort.fairnessScore}/100
                  </span>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Proxy Risk Matrix Modal */}
      {showProxyModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          backdropFilter: 'blur(4px)'
        }}>
          <div style={{
            backgroundColor: 'var(--color-surface-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '650px',
            width: '90%',
            maxHeight: '85vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldAlert size={20} color="var(--color-accent-amber)" />
                <h3 style={{ margin: 0, fontSize: '18px' }}>Proxy Feature Detection & Correlation Matrix</h3>
              </div>
              <button
                onClick={() => setShowProxyModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '18px' }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
              In high-stakes AI (e.g. lending, hiring), models can inadvertently discriminate even when protected attributes are removed, because non-protected features act as proxies. Below is the empirical correlation matrix between input features and protected groups.
            </p>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--color-text-secondary)' }}>
                  <th style={{ padding: '8px' }}>Feature</th>
                  <th style={{ padding: '8px' }}>Protected Attribute</th>
                  <th style={{ padding: '8px' }}>Correlation ($r$)</th>
                  <th style={{ padding: '8px' }}>Proxy Risk</th>
                </tr>
              </thead>
              <tbody>
                {proxyCorrelations.map((pc, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>{pc.feature}</td>
                    <td style={{ padding: '10px 8px', color: 'var(--color-text-secondary)' }}>{pc.protectedAttribute}</td>
                    <td style={{ padding: '10px 8px', fontFamily: 'monospace' }}>{pc.correlation.toFixed(3)}</td>
                    <td style={{ padding: '10px 8px' }}>
                      <span style={{
                        padding: '3px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: pc.riskLevel === 'High' ? 'rgba(229,62,62,0.2)' : pc.riskLevel === 'Medium' ? 'rgba(246,173,85,0.2)' : 'rgba(44,158,110,0.2)',
                        color: pc.riskLevel === 'High' ? 'var(--color-accent-red)' : pc.riskLevel === 'Medium' ? 'var(--color-accent-amber)' : 'var(--color-accent-teal)'
                      }}>
                        {pc.riskLevel} Risk
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                onClick={() => setShowProxyModal(false)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'var(--color-accent-teal)',
                  color: 'var(--color-surface-primary)',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer'
                }}
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Recommendations Panel */}
      <RecommendationsPanel
        metrics={metrics}
        pulseGroups={pulseGroups}
        rawDataLength={rawData.length}
      />
    </div>
  );
};
