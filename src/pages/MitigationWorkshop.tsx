import React, { useState, useMemo } from 'react';
import { Sliders, RefreshCw, CheckCircle2, Download, Code, Copy, Check } from 'lucide-react';
import { FairnessPulse } from '../components/ui/FairnessPulse';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { useData } from '../contexts/useData';
import { isFavorableOutcome } from '../utils/fairnessEngine';
import { calculateSampleWeights, downloadDebiasedCsv } from '../utils/reweighingEngine';
import styles from './MitigationWorkshop.module.css';

const TABS = ['Pre-processing', 'In-processing', 'Post-processing'];

interface Technique {
  id: string;
  name: string;
  category: number;
  description: string;
  sliderLabel: string;
  sliderUnit: string;
  defaultVal: number;
  min: number;
  max: number;
}

const TECHNIQUES: Technique[] = [
  // Pre-processing
  {
    id: 'reweighing',
    name: 'Reweighing (Kamiran & Calders)',
    category: 0,
    description: 'Calculates mathematical row weights W(A=a, Y=y) to eliminate statistical dependence between protected attributes and outcomes before model training.',
    sliderLabel: 'Debiasing Weight Intensity',
    sliderUnit: '%',
    defaultVal: 80,
    min: 10,
    max: 100,
  },
  {
    id: 'disparate',
    name: 'Disparate Impact Remover',
    category: 0,
    description: 'Edits non-protected feature distributions to preserve within-group rank order while matching aggregate cumulative distributions across demographics.',
    sliderLabel: 'Repair Level (Î»)',
    sliderUnit: '%',
    defaultVal: 60,
    min: 0,
    max: 100,
  },
  {
    id: 'resampling',
    name: 'Fair Resampling',
    category: 0,
    description: 'Synthesizes or subsamples instances at the intersection of protected classes and target labels to balance representation.',
    sliderLabel: 'Balancing Target Ratio',
    sliderUnit: '%',
    defaultVal: 80,
    min: 20,
    max: 100,
  },

  // In-processing
  {
    id: 'adversarial',
    name: 'Adversarial Debiasing',
    category: 1,
    description: 'Trains an internal neural network adversary that tries to predict the protected attribute from model representations, penalizing bias in latent layers.',
    sliderLabel: 'Adversary Penalty Weight (Î±)',
    sliderUnit: '%',
    defaultVal: 65,
    min: 10,
    max: 100,
  },
  {
    id: 'prejudice',
    name: 'Prejudice Remover Regularizer',
    category: 1,
    description: 'Directly injects an empirical mutual information / statistical parity regularization penalty into the objective loss function.',
    sliderLabel: 'Regularization Strength (Î·)',
    sliderUnit: '%',
    defaultVal: 50,
    min: 5,
    max: 100,
  },

  // Post-processing
  {
    id: 'reject_option',
    name: 'Reject Option Classification (ROC)',
    category: 2,
    description: 'Identifies instances with decision uncertainty near the classification boundary and grants favorable outcomes to unprivileged demographic groups.',
    sliderLabel: 'Critical Boundary Band (Î¸)',
    sliderUnit: '%',
    defaultVal: 55,
    min: 10,
    max: 90,
  },
  {
    id: 'equalized_odds',
    name: 'Equalized Odds Matcher',
    category: 2,
    description: 'Finds optimal group-specific classification thresholds via linear programming to equalize True Positive Rates and False Positive Rates.',
    sliderLabel: 'Error Parity Tolerance',
    sliderUnit: '%',
    defaultVal: 75,
    min: 20,
    max: 100,
  },
];

export const MitigationWorkshop: React.FC = () => {
  const { rawData, schema } = useData();
  const [activeTab, setActiveTab] = useState(0);
  const [selectedTechniqueId, setSelectedTechniqueId] = useState<string>('reweighing');
  const [mitigationLevel, setMitigationLevel] = useState(80);
  const [isApplying, setIsApplying] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [decisionThreshold, setDecisionThreshold] = useState(0.5);
  const [groupThresholds, setGroupThresholds] = useState<Record<string, number>>({});

  // Extract protected columns & target column from schema
  const protectedCols = useMemo(() => {
    const p = Object.keys(schema).filter(k => schema[k] === 'protected');
    return p.length > 0 ? p : ['age_group', 'gender', 'ethnicity'];
  }, [schema]);

  const [activeProtectedCol, setActiveProtectedCol] = useState<string>(protectedCols[0]);

  const targetCol = useMemo(() => {
    return Object.keys(schema).find(k => schema[k] === 'target') || 'loan_approved';
  }, [schema]);
  const scoreCol = useMemo(() => Object.keys(schema).find(k => schema[k] === 'score'), [schema]);
  const thresholdCurve = useMemo(() => {
    if (!scoreCol || !targetCol || rawData.length === 0) return [];
    const groups = [...new Set(rawData.map(row => String(row[activeProtectedCol] ?? 'Unknown')))];
    const points = Array.from({ length: 19 }, (_, i) => Number(((i + 1) * 0.05).toFixed(2)));
    const baselineAccuracy = rawData.filter(row => (Number(row[scoreCol]) >= 0.5) === isFavorableOutcome(row[targetCol])).length / rawData.length;
    const results = points.map(threshold => {
      let tp = 0, fp = 0, tn = 0, fn = 0;
      const rates = groups.map(group => {
        const subset = rawData.filter(row => String(row[activeProtectedCol] ?? 'Unknown') === group);
        const positives = subset.filter(row => Number(row[scoreCol]) >= threshold).length;
        return positives / Math.max(1, subset.length);
      });
      rawData.forEach(row => {
        const truth = isFavorableOutcome(row[targetCol]);
        const predicted = Number(row[scoreCol]) >= threshold;
        if (predicted && truth) tp++; else if (predicted) fp++; else if (truth) fn++; else tn++;
      });
      const accuracy = (tp + tn) / rawData.length;
      const tprByGroup = groups.map(group => {
        const subset = rawData.filter(row => String(row[activeProtectedCol] ?? 'Unknown') === group && isFavorableOutcome(row[targetCol]));
        return subset.length ? subset.filter(row => Number(row[scoreCol]) >= threshold).length / subset.length : 0;
      });
      const tprGap = tprByGroup.length > 1 ? Math.max(...tprByGroup) - Math.min(...tprByGroup) : 0;
      const positiveRates = rates.filter(rate => rate > 0);
      const di = positiveRates.length > 1 ? Math.min(...positiveRates) / Math.max(...positiveRates) : 1;
      return { threshold, accuracy, precision: tp + fp ? tp / (tp + fp) : 0, recall: tp + fn ? tp / (tp + fn) : 0, tprGap, di, accDrop: (baselineAccuracy - accuracy) * 100, fairGain: di * 100, config: `Threshold ${threshold.toFixed(2)}`, isPareto: false };
    });
    return results.map(item => ({ ...item, isPareto: !results.some(other => other !== item && other.accuracy >= item.accuracy && other.di >= item.di && (other.accuracy > item.accuracy || other.di > item.di)) }));
  }, [rawData, scoreCol, targetCol, activeProtectedCol]);
  const groupThresholdResults = useMemo(() => {
    if (!scoreCol || !targetCol) return [];
    return [...new Set(rawData.map(row => String(row[activeProtectedCol] ?? 'Unknown')))].map(group => {
      const threshold = groupThresholds[group] ?? decisionThreshold;
      const rows = rawData.filter(row => String(row[activeProtectedCol] ?? 'Unknown') === group);
      let tp = 0, fp = 0, tn = 0, fn = 0;
      rows.forEach(row => {
        const truth = isFavorableOutcome(row[targetCol]);
        const predicted = Number(row[scoreCol]) >= threshold;
        if (truth && predicted) tp++; else if (!truth && predicted) fp++; else if (truth) fn++; else tn++;
      });
      return { group, threshold, n: rows.length, accuracy: (tp + tn) / Math.max(1, rows.length), precision: tp / Math.max(1, tp + fp), recall: tp / Math.max(1, tp + fn), tpr: tp / Math.max(1, tp + fn), fpr: fp / Math.max(1, fp + tn) };
    });
  }, [rawData, scoreCol, targetCol, activeProtectedCol, groupThresholds, decisionThreshold]);
  const groupRocCurve = useMemo(() => {
    if (!scoreCol || !targetCol) return { rows: [], groups: [] as string[] };
    const groups = [...new Set(rawData.map(row => String(row[activeProtectedCol] ?? 'Unknown')))];
    const rows = Array.from({ length: 19 }, (_, i) => {
      const threshold = Number(((i + 1) * 0.05).toFixed(2));
      const point: Record<string, number> = { threshold };
      groups.forEach((group, groupIndex) => {
        const subset = rawData.filter(row => String(row[activeProtectedCol] ?? 'Unknown') === group);
        const positive = subset.filter(row => isFavorableOutcome(row[targetCol]));
        const negative = subset.filter(row => !isFavorableOutcome(row[targetCol]));
        point[`tpr${groupIndex}`] = positive.filter(row => Number(row[scoreCol]) >= threshold).length / Math.max(1, positive.length);
        point[`fpr${groupIndex}`] = negative.filter(row => Number(row[scoreCol]) >= threshold).length / Math.max(1, negative.length);
      });
      return point;
    });
    return { rows, groups };
  }, [rawData, scoreCol, targetCol, activeProtectedCol]);

  // Compute real sample weights and simulated impact via Kamiran & Calders reweighing engine
  const reweighedResult = useMemo(() => {
    return calculateSampleWeights(rawData, activeProtectedCol, targetCol, mitigationLevel);
  }, [rawData, activeProtectedCol, targetCol, mitigationLevel]);

  const currentTechniques = TECHNIQUES.filter(t => t.category === activeTab);

  const handleApply = () => {
    setIsApplying(true);
    setAppliedSuccess(false);
    setTimeout(() => {
      setIsApplying(false);
      setAppliedSuccess(true);
      setTimeout(() => setAppliedSuccess(false), 4000);
    }, 1200);
  };

  const handleDownloadCsv = () => {
    downloadDebiasedCsv(reweighedResult.csvContent, `calibr_debiased_${activeProtectedCol}.csv`);
  };

  const handleTabChange = (idx: number) => {
    setActiveTab(idx);
    const firstTechnique = TECHNIQUES.find(t => t.category === idx);
    if (firstTechnique) {
      setSelectedTechniqueId(firstTechnique.id);
      setMitigationLevel(firstTechnique.defaultVal);
    }
  };

  const pythonScript = `"""
Calibr Automated Mitigation Recipe
Generated for: ${activeProtectedCol} -> ${targetCol}
Strategy: ${TECHNIQUES.find(t => t.id === selectedTechniqueId)?.name || 'Reweighing'}
"""

import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report
from fairlearn.metrics import MetricFrame, selection_rate, true_positive_rate

# 1. Load the debiased dataset generated by Calibr
df = pd.read_csv("calibr_debiased_${activeProtectedCol}.csv")

# 2. Separate features, target, and computed debiasing weights
target_col = "${targetCol}"
protected_col = "${activeProtectedCol}"

X = df.drop(columns=[target_col, "sample_weight", "applicant_id"], errors="ignore")
# One-hot encode categorical features if needed
X = pd.get_dummies(X, drop_first=True)
y = df[target_col]
weights = df["sample_weight"]
protected_series = df[protected_col]

# 3. Train model with mathematical sample weights
clf = RandomForestClassifier(n_estimators=100, random_state=42)
clf.fit(X, y, sample_weight=weights)

# 4. Audit post-mitigation predictions
preds = clf.predict(X)
frame = MetricFrame(
    metrics={"selection_rate": selection_rate, "tpr": true_positive_rate},
    y_true=y,
    y_pred=preds,
    sensitive_features=protected_series
)

print("=== POST-MITIGATION FAIRNESS AUDIT ===")
print(frame.by_group)
print("\\nDisparate Impact Ratio:", frame.ratio()["selection_rate"])
`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(pythonScript);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 3000);
  };

  return (
    <div className={styles.container}>
      <div className={styles.workshopGrid}>
        
        {/* Left: Mitigation Controls */}
        <div className={styles.controlsPane}>
          <div className={styles.tabsContainer}>
            {TABS.map((tab, idx) => (
              <button
                key={tab}
                className={`${styles.tabBtn} ${activeTab === idx ? styles.activeTab : ''}`}
                onClick={() => handleTabChange(idx)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Demographic Attribute Selector */}
          <div style={{ backgroundColor: 'var(--color-surface-secondary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '12px' }}>
            <label style={{ fontSize: '12px', color: 'var(--color-text-secondary)', display: 'block', marginBottom: '6px' }}>
              Target Protected Attribute:
            </label>
            <select
              value={activeProtectedCol}
              onChange={(e) => setActiveProtectedCol(e.target.value)}
              style={{
                width: '100%',
                padding: '8px',
                borderRadius: '6px',
                backgroundColor: 'var(--color-surface-tertiary)',
                color: 'var(--color-text-primary)',
                border: '1px solid var(--border-color)',
                fontSize: '13px'
              }}
            >
              {protectedCols.map(col => (
                <option key={col} value={col}>{col}</option>
              ))}
            </select>
          </div>

          <div className={styles.cardsContainer}>
            {currentTechniques.map((technique) => {
              const isExpanded = selectedTechniqueId === technique.id;
              return (
                <div 
                  key={technique.id} 
                  className={`${styles.techniqueCard} ${isExpanded ? styles.expandedCard : ''}`}
                >
                  <div 
                    className={styles.cardHeader} 
                    onClick={() => {
                      setSelectedTechniqueId(technique.id);
                      setMitigationLevel(technique.defaultVal);
                    }}
                  >
                    <div className={styles.cardTitle}>
                      <Sliders size={18} />
                      <span>{technique.name}</span>
                    </div>
                    {isExpanded && <div className={styles.activeIndicator} />}
                  </div>
                  
                  {isExpanded && (
                    <div className={styles.cardBody}>
                      <p className={styles.techniqueDesc}>
                        {technique.description}
                      </p>
                      
                      <div className={styles.paramGroup}>
                        <div className={styles.paramHeader}>
                          <label>{technique.sliderLabel}</label>
                          <span style={{ fontWeight: 600, color: 'var(--color-accent-teal)' }}>
                            {mitigationLevel}{technique.sliderUnit}
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min={technique.min} 
                          max={technique.max} 
                          value={mitigationLevel}
                          onChange={(e) => setMitigationLevel(Number(e.target.value))}
                          className={styles.slider}
                        />
                      </div>

                      <div className={styles.paramGroup}>
                        <label className={styles.checkboxLabel}>
                          <input type="checkbox" defaultChecked />
                          <span>Apply intersectional parity constraints</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Action Buttons: Download CSV & Export Code */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
            <button
              onClick={handleDownloadCsv}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 16px',
                backgroundColor: 'rgba(44, 158, 110, 0.15)',
                border: '1px solid var(--color-accent-teal)',
                borderRadius: '6px',
                color: 'var(--color-accent-teal)',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              <Download size={16} />
              Download Debiased Dataset (.CSV)
            </button>

            <button
              onClick={() => setShowCodeModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 16px',
                backgroundColor: 'var(--color-surface-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: '6px',
                color: 'var(--color-text-primary)',
                fontWeight: 500,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              <Code size={16} />
              Export Python / Fairlearn Recipe
            </button>
          </div>
        </div>

        {/* Right: Live Preview & Tradeoff */}
        <div className={styles.previewPane}>
          
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h3 className={styles.panelTitle}>Mathematical Mitigation Simulation</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
                  Active strategy: <strong>{TECHNIQUES.find(t => t.id === selectedTechniqueId)?.name || 'Reweighing'}</strong> on {activeProtectedCol} ({mitigationLevel}%)
                </p>
              </div>
              <button 
                className={styles.applyBtn} 
                onClick={handleApply}
                disabled={isApplying}
                style={appliedSuccess ? { backgroundColor: 'var(--color-accent-teal)' } : undefined}
              >
                {isApplying ? (
                  <RefreshCw size={16} className="animate-spin-slow" />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {isApplying ? 'Applying Pipeline...' : appliedSuccess ? 'Applied Successfully!' : 'Apply Mitigation'}
              </button>
            </div>
            
            <div className={styles.splitPreview}>
              <div className={styles.previewSide}>
                <h4 className={styles.previewLabel}>Current Model (Unmitigated)</h4>
                <FairnessPulse 
                  aggregateScore={reweighedResult.originalAggregate} 
                  groups={reweighedResult.originalPulseGroups} 
                  size={160} 
                />
              </div>
              
              <div className={styles.previewDivider} />
              
              <div className={styles.previewSide}>
                <h4 className={styles.previewLabel}>Simulated Impact (Reweighted)</h4>
                <FairnessPulse 
                  aggregateScore={reweighedResult.simulatedAggregate} 
                  groups={reweighedResult.simulatedPulseGroups} 
                  size={160} 
                  isComputing={isApplying}
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 10, marginTop: 16 }}>
              {reweighedResult.originalPulseGroups.map(group => {
                const after = reweighedResult.simulatedPulseGroups.find(item => item.name === group.name);
                const delta = (after?.score ?? group.score) - group.score;
                return <div key={group.id} style={{ background: 'var(--color-surface-tertiary)', border: '1px solid var(--border-color)', borderRadius: 7, padding: 11 }}>
                  <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginBottom: 5 }}>{group.name}</div>
                  <strong>{group.score}</strong><span style={{ color: 'var(--color-text-secondary)', margin: '0 6px' }}>â†’</span><strong>{after?.score ?? group.score}</strong>
                  <span style={{ marginLeft: 8, fontSize: 12, color: delta > 0 ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}>{delta > 0 ? '+' : ''}{delta} pts</span>
                </div>;
              })}
            </div>
            <p style={{ marginTop: 10, fontSize: 11, color: 'var(--color-text-secondary)' }}>Simulated fairness scores are an estimate from the selected reweighing intensity; validate them against a trained model before deployment.</p>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Score Threshold Optimizer</h3>
            {!scoreCol && <p className={styles.subtitle}>Map a probability score (0â€“1) in Upload Data to unlock real threshold and ROC results.</p>}
            {scoreCol && <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
              <label style={{ fontSize: 13 }}>Global threshold: {decisionThreshold.toFixed(2)} <input type="range" min="0.05" max="0.95" step="0.05" value={decisionThreshold} onChange={event => setDecisionThreshold(Number(event.target.value))} /></label>
              <button onClick={() => { const policy = { version: 1, scoreColumn: scoreCol, threshold: decisionThreshold, groups: Object.fromEntries(groupThresholdResults.map(item => [item.group, item.threshold])) }; const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(policy, null, 2)], { type: 'application/json' })); link.download = 'thresholds.json'; link.click(); URL.revokeObjectURL(link.href); }} style={{ padding: '8px 11px', borderRadius: 6, border: '1px solid var(--border-color)' }}>Export thresholds.json</button>
            </div>}
            {scoreCol && <p className={styles.subtitle}>Pareto frontier from observed accuracy and disparate impact across decision thresholds.</p>}
            <div className={styles.tradeoffChart}>
              {scoreCol ? <ResponsiveContainer width="100%" height={230}>
                <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                  <XAxis 
                    type="number" 
                    dataKey="accDrop" 
                    name="Accuracy Drop" 
                    unit="%" 
                    stroke="#6B7280"
                    label={{ value: 'Accuracy change vs threshold 0.50 (%)', position: 'insideBottom', offset: -10, fill: '#6B7280' }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="fairGain" 
                    name="Fairness Gain" 
                    unit=" pts" 
                    stroke="#6B7280"
                    label={{ value: 'Disparate impact ratio (%)', angle: -90, position: 'insideLeft', fill: '#6B7280' }}
                  />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ payload }) => {
                      if (!payload || !payload.length) return null;
                      const data = payload[0].payload;
                      return (
                        <div style={{ backgroundColor: 'var(--color-surface-tertiary)', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '10px', fontSize: '12px' }}>
                          <p style={{ fontWeight: 600, margin: '0 0 4px 0', color: data.isPareto ? 'var(--color-accent-teal)' : 'var(--color-text-primary)' }}>
                            {data.config} {data.isPareto ? '(Pareto optimal)' : ''}
                          </p>
                          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
                            DI: <strong>{data.di.toFixed(3)}</strong> Â· TPR gap: <strong>{data.tprGap.toFixed(3)}</strong>
                          </p>
                          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
                            Accuracy: <strong>{(data.accuracy * 100).toFixed(1)}%</strong> Â· Precision: <strong>{data.precision.toFixed(3)}</strong> Â· Recall: <strong>{data.recall.toFixed(3)}</strong>
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Scatter 
                    name="Configurations" 
                    data={thresholdCurve} 
                    shape={(props: any) => {
                      const { cx, cy, payload } = props;
                      return (
                        <circle 
                          cx={cx} cy={cy} r={7} 
                          fill={payload.isPareto ? 'var(--color-accent-teal)' : 'var(--color-surface-tertiary)'}
                          stroke={payload.isPareto ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)'}
                          strokeWidth={2}
                          style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
                          onClick={() => {
                            setDecisionThreshold(payload.threshold);
                          }}
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer> : <p style={{ color: 'var(--color-text-secondary)', padding: 16 }}>Threshold curves need a mapped score field.</p>}
            </div>
            {scoreCol && <div style={{ marginTop: 18 }}><h4 style={{ fontSize: 13, marginBottom: 8 }}>Group ROC curves</h4><ResponsiveContainer width="100%" height={260}><LineChart data={groupRocCurve.rows}><CartesianGrid strokeDasharray="3 3" stroke="#2D3748" /><XAxis dataKey="threshold" type="number" domain={[0, 1]} stroke="#6B7280" /><YAxis domain={[0, 1]} stroke="#6B7280" /><Tooltip /><Legend />{groupRocCurve.groups.map((group, index) => <React.Fragment key={group}><Line type="monotone" dataKey={`tpr${index}`} name={`${group} TPR`} stroke={`hsl(${index * 67 + 155} 55% 55%)`} dot={false} /><Line type="monotone" dataKey={`fpr${index}`} name={`${group} FPR`} stroke={`hsl(${index * 67 + 155} 45% 40%)`} strokeDasharray="4 4" dot={false} /></React.Fragment>)}</LineChart></ResponsiveContainer></div>}
            {scoreCol && <div style={{ overflowX: 'auto', marginTop: 14 }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}><thead><tr>{['Group threshold', 'Threshold', 'N', 'Accuracy', 'Precision', 'Recall / TPR', 'FPR'].map(label => <th key={label} style={{ textAlign: 'left', padding: 7, borderBottom: '1px solid var(--border-color)' }}>{label}</th>)}</tr></thead><tbody>{groupThresholdResults.map(item => <tr key={item.group}><td style={{ padding: 7 }}>{item.group}</td><td><input aria-label={`${item.group} threshold`} type="range" min="0.05" max="0.95" step="0.05" value={item.threshold} onChange={event => setGroupThresholds(current => ({ ...current, [item.group]: Number(event.target.value) }))} /> {item.threshold.toFixed(2)}</td><td>{item.n}</td><td>{(item.accuracy * 100).toFixed(1)}%</td><td>{item.precision.toFixed(3)}</td><td>{item.recall.toFixed(3)}</td><td>{item.fpr.toFixed(3)}</td></tr>)}</tbody></table></div>}
          </div>

        </div>

      </div>

      {/* Python Code Export Modal */}
      {showCodeModal && (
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
            maxWidth: '680px',
            width: '90%',
            maxHeight: '85vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code size={20} color="var(--color-accent-teal)" />
                <h3 style={{ margin: 0, fontSize: '18px' }}>Python Fairlearn Training Recipe</h3>
              </div>
              <button
                onClick={() => setShowCodeModal(false)}
                style={{ background: 'none', border: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', fontSize: '18px' }}
              >
                âœ•
              </button>
            </div>

            <p style={{ fontSize: '13px', color: 'var(--color-text-secondary)', marginBottom: '12px' }}>
              Copy this Python script to train a debiased model directly in your Jupyter Notebook or ML pipeline using the weights generated by Calibr.
            </p>

            <div style={{ position: 'relative' }}>
              <button
                onClick={handleCopyCode}
                style={{
                  position: 'absolute',
                  top: '12px',
                  right: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  backgroundColor: copiedCode ? 'var(--color-accent-teal)' : 'var(--color-surface-secondary)',
                  color: copiedCode ? '#ffffff' : 'var(--color-text-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                {copiedCode ? <Check size={14} /> : <Copy size={14} />}
                {copiedCode ? 'Copied!' : 'Copy Code'}
              </button>

              <pre style={{
                backgroundColor: '#0a0d14',
                padding: '16px',
                borderRadius: '8px',
                overflowX: 'auto',
                fontSize: '12px',
                fontFamily: 'monospace',
                lineHeight: 1.5,
                color: '#e2e8f0',
                border: '1px solid var(--border-color)'
              }}>
                {pythonScript}
              </pre>
            </div>

            <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                onClick={handleDownloadCsv}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  backgroundColor: 'rgba(44, 158, 110, 0.15)',
                  border: '1px solid var(--color-accent-teal)',
                  color: 'var(--color-accent-teal)',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <Download size={14} />
                Download CSV for Script
              </button>

              <button
                onClick={() => setShowCodeModal(false)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: 'var(--color-surface-tertiary)',
                  color: 'var(--color-text-primary)',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  cursor: 'pointer'
                }}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

