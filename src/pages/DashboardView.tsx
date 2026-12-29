import React, { useState } from 'react';
import { FairnessPulse } from '../components/ui/FairnessPulse';
import { MetricCard } from '../components/ui/MetricCard';
import { RecommendationsPanel } from '../components/ui/RecommendationsPanel';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useData } from '../contexts/useData';
import { ShieldAlert, CheckCircle2, ChevronRight } from 'lucide-react';
import styles from './DashboardView.module.css';

export const DashboardView: React.FC = () => {
  const { rawData, schema, datasetName, fairnessResult, updateReferenceGroup } = useData();
  const [showProxyModal, setShowProxyModal] = useState(false);
  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(null);

  const {
    pulseGroups,
    metrics,
    aggregateScore,
    biasBreakdown,
    cohorts,
    intersectionalCohorts,
    proxyCorrelations,
    overallSelectionRate,
    targetColumn
  } = fairnessResult;

  const highRiskProxies = proxyCorrelations.filter(p => p.riskLevel === 'High');
  const intersectionKeys = Object.keys(intersectionalCohorts[0]?.attributes ?? {});
  const intersectionRowValues = intersectionKeys.length ? [...new Set(intersectionalCohorts.map(item => item.attributes[intersectionKeys[0]]))] : [];
  const intersectionColumnValues = intersectionKeys.length > 1 ? [...new Set(intersectionalCohorts.map(item => item.attributes[intersectionKeys[1]]))] : [];
  const featureColumns = Object.keys(schema).filter(key => schema[key] === 'feature');
  const duplicateRows = rawData.length - new Set(rawData.map(row => JSON.stringify(row, Object.keys(row).sort()))).size;
  const nearDuplicatePairs = (() => {
    const sample = rawData.slice(0, 500);
    const numericFeatures = featureColumns.filter(key => sample.some(row => typeof row[key] === 'number'));
    const ranges = Object.fromEntries(numericFeatures.map(key => { const values = sample.map(row => Number(row[key])).filter(Number.isFinite); return [key, Math.max(...values, 0) - Math.min(...values, 0) || 1]; }));
    let pairs = 0;
    for (let left = 0; left < sample.length; left++) for (let right = left + 1; right < sample.length; right++) {
      const similar = numericFeatures.length > 0 && numericFeatures.every(key => {
        return Number.isFinite(Number(sample[left][key])) && Number.isFinite(Number(sample[right][key])) && Math.abs(Number(sample[left][key]) - Number(sample[right][key])) / ranges[key] <= 0.005;
      });
      if (similar) pairs++;
    }
    return pairs;
  })();
  const qualityGroups = cohorts.map(cohort => {
    const rows = rawData.filter(row => String(row[cohort.attribute] ?? 'Unknown') === cohort.value);
    const missing = rows.reduce((count, row) => count + featureColumns.filter(key => row[key] === null || row[key] === undefined || row[key] === '').length, 0);
    const shifts = featureColumns.map(key => {
      if (rawData.some(row => typeof row[key] === 'number')) {
        const all = rawData.map(row => Number(row[key])).filter(Number.isFinite);
        const group = rows.map(row => Number(row[key])).filter(Number.isFinite);
        const mean = all.reduce((sum, value) => sum + value, 0) / Math.max(1, all.length);
        const std = Math.sqrt(all.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, all.length)) || 1;
        const groupMean = group.reduce((sum, value) => sum + value, 0) / Math.max(1, group.length);
        return Math.abs(groupMean - mean) / std;
      }
      const values = [...new Set(rawData.map(row => String(row[key] ?? 'Missing')))];
      return values.reduce((sum, value) => sum + Math.abs(rows.filter(row => String(row[key] ?? 'Missing') === value).length / Math.max(1, rows.length) - rawData.filter(row => String(row[key] ?? 'Missing') === value).length / Math.max(1, rawData.length)), 0) / 2;
    });
    return { cohort, missingRate: featureColumns.length ? missing / Math.max(1, rows.length * featureColumns.length) : 0, distributionShift: shifts.length ? Math.max(...shifts) : 0 };
  });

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
              {datasetName} Â· {rawData.length.toLocaleString()} records Â· Target: <strong>{targetColumn || 'Auto-Detected'}</strong> (Base Approval: {(overallSelectionRate * 100).toFixed(1)}%)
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
                  <strong>{pc.feature}</strong> â†” {pc.protectedAttribute}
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
          <label style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>Reference group <select value={fairnessResult.referenceGroup ?? ''} onChange={event => updateReferenceGroup(event.target.value)} style={{ marginLeft: 6, padding: 7, background: 'var(--color-surface-tertiary)', border: '1px solid var(--border-color)', borderRadius: 5 }}><option value="">Highest selection rate</option>{cohorts.filter(cohort => cohort.attribute === cohorts[0]?.attribute).map(cohort => <option key={cohort.id} value={`${cohort.attribute}:${cohort.value}`}>{cohort.attribute}: {cohort.value}</option>)}</select></label>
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
                    <div><strong>EEOC 4/5ths Rule:</strong> {isFailingEEOC ? 'VIOLATION (<0.80)' : 'COMPLIANT (â‰¥0.80)'}</div>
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

      <section className={styles.bottomSection}>
        <h3 className={styles.panelTitle}>Data Quality Checks</h3>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, marginBottom: 10 }}>{duplicateRows.toLocaleString()} exact duplicate rows Â· {nearDuplicatePairs.toLocaleString()} near-match pairs among the first {Math.min(500, rawData.length)} rows Â· feature missingness by protected group</p>
        {qualityGroups.length > 0 && <div style={{ overflowX: 'auto', marginBottom: 20 }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}><thead><tr><th style={{ textAlign: 'left', padding: 7 }}>Group</th><th style={{ textAlign: 'left', padding: 7 }}>Rows</th><th style={{ textAlign: 'left', padding: 7 }}>Missing feature values</th><th style={{ textAlign: 'left', padding: 7 }}>Feature shift index</th></tr></thead><tbody>{qualityGroups.map(({ cohort, missingRate, distributionShift }) => <tr key={`quality_${cohort.id}`}><td style={{ padding: 7 }}>{cohort.attribute}: {cohort.value}</td><td>{cohort.totalCount}</td><td style={{ color: missingRate > 0.1 ? 'var(--color-accent-amber)' : 'inherit' }}>{(missingRate * 100).toFixed(1)}%</td><td>{distributionShift.toFixed(2)} {distributionShift > 1 ? 'Ïƒ / TV' : 'Ïƒ / TV'}</td></tr>)}</tbody></table></div>}
        <h3 className={styles.panelTitle}>Intersectional Subgroups</h3>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, marginBottom: 12 }}>Click a cell to inspect its sample size, selection rate, and statistical power.</p>
        {intersectionalCohorts.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 8 }}>
          {intersectionalCohorts.map(group => <button key={group.id} onClick={() => setSelectedCohortId(selectedCohortId === group.id ? null : group.id)} style={{ textAlign: 'left', padding: 12, borderRadius: 8, border: `1px solid ${selectedCohortId === group.id ? 'var(--color-accent-teal)' : 'var(--border-color)'}`, background: group.fairnessScore < 60 ? 'rgba(229,62,62,.16)' : group.fairnessScore < 80 ? 'rgba(246,173,85,.14)' : 'var(--color-surface-secondary)' }}>
            <strong>{group.name}</strong><div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 5 }}>n={group.totalCount} Â· {group.positiveCount} favorable</div><div style={{ marginTop: 4 }}>{(group.selectionRate * 100).toFixed(1)}% selection Â· score {group.fairnessScore}</div>
            {selectedCohortId === group.id && <div style={{ fontSize: 12, marginTop: 8, color: 'var(--color-accent-amber)' }}>{group.totalCount < 30 ? 'Insufficient statistical power (n < 30).' : 'Sample size meets the basic n â‰¥ 30 check.'}</div>}
          </button>)}
        </div> : <p style={{ color: 'var(--color-text-secondary)' }}>Map at least two protected attributes to explore intersectional subgroups.</p>}
        {intersectionKeys.length > 1 && <div style={{ overflowX: 'auto', marginTop: 14 }}><table style={{ borderCollapse: 'separate', borderSpacing: 4, minWidth: 420 }}><thead><tr><th>{intersectionKeys[0]} Ã— {intersectionKeys[1]}</th>{intersectionColumnValues.map(value => <th key={value} style={{ padding: 8 }}>{value}</th>)}</tr></thead><tbody>{intersectionRowValues.map(rowValue => <tr key={rowValue}><th style={{ textAlign: 'left', padding: 8 }}>{rowValue}</th>{intersectionColumnValues.map(columnValue => { const cell = intersectionalCohorts.find(item => item.attributes[intersectionKeys[0]] === rowValue && item.attributes[intersectionKeys[1]] === columnValue); return <td key={columnValue}>{cell ? <button onClick={() => setSelectedCohortId(selectedCohortId === cell.id ? null : cell.id)} aria-label={`${rowValue}, ${columnValue}: ${cell.totalCount} rows, ${(cell.selectionRate * 100).toFixed(1)}% selected`} title={`n=${cell.totalCount} Â· selection ${(cell.selectionRate * 100).toFixed(1)}%`} style={{ width: 112, minHeight: 58, borderRadius: 6, background: cell.fairnessScore < 60 ? 'rgba(229,62,62,.4)' : cell.fairnessScore < 80 ? 'rgba(246,173,85,.35)' : 'rgba(44,158,110,.28)', border: selectedCohortId === cell.id ? '2px solid white' : '1px solid var(--border-color)' }}><strong>{(cell.selectionRate * 100).toFixed(1)}%</strong><small style={{ display: 'block' }}>n={cell.totalCount}</small></button> : <span>â€”</span>}</td>; })}</tr>)}</tbody></table></div>}
        {cohorts.some(cohort => cohort.confusion) && <div style={{ overflowX: 'auto', marginTop: 18 }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}><thead><tr>{['Group', 'TPR', 'FPR', 'FNR', 'Precision', 'TP / FP / TN / FN', 'Brier', '95% selection CI', 'p vs reference', 'Power'].map(label => <th key={label} style={{ textAlign: 'left', padding: 8, borderBottom: '1px solid var(--border-color)' }}>{label}</th>)}</tr></thead><tbody>{cohorts.map(cohort => <tr key={cohort.id}><td style={{ padding: 8 }}>{cohort.attribute}: {cohort.value}</td><td>{cohort.tpr == null ? 'â€”' : cohort.tpr.toFixed(3)}</td><td>{cohort.fpr == null ? 'â€”' : cohort.fpr.toFixed(3)}</td><td>{cohort.fnr == null ? 'â€”' : cohort.fnr.toFixed(3)}</td><td>{cohort.precision == null ? 'â€”' : cohort.precision.toFixed(3)}</td><td>{cohort.confusion ? `${cohort.confusion.tp} / ${cohort.confusion.fp} / ${cohort.confusion.tn} / ${cohort.confusion.fn}` : 'â€”'}</td><td>{cohort.brierScore == null ? 'â€”' : cohort.brierScore.toFixed(3)}</td><td>{cohort.selectionRateInterval?.map(value => `${(value * 100).toFixed(1)}%`).join('â€“') ?? 'â€”'}</td><td>{cohort.disparityPValue == null ? 'â€”' : cohort.disparityPValue.toFixed(4)}</td><td>{cohort.insufficientPower ? 'Insufficient' : 'Basic'}</td></tr>)}</tbody></table></div>}
      </section>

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
                âœ•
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

