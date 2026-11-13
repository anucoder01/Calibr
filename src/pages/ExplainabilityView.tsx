import React, { useState, useMemo } from 'react';
import { VegaEmbed } from 'react-vega';
import { AlertTriangle, Info, Sliders, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';
import styles from './ExplainabilityView.module.css';

// Representative dataset for SHAP Beeswarm
const shapData = [
  { feature: 'Income', shap_value: 2.5, feature_value: 80000, id: 1 },
  { feature: 'Income', shap_value: -1.2, feature_value: 45000, id: 2 },
  { feature: 'Income', shap_value: 0.4, feature_value: 54000, id: 3 },
  { feature: 'Age', shap_value: 0.8, feature_value: 35, id: 1 },
  { feature: 'Age', shap_value: -0.5, feature_value: 65, id: 2 },
  { feature: 'Age', shap_value: -0.3, feature_value: 23, id: 3 },
  { feature: 'Credit History', shap_value: 1.5, feature_value: 5, id: 1 },
  { feature: 'Credit History', shap_value: -2.1, feature_value: 1, id: 2 },
  { feature: 'Credit History', shap_value: -0.4, feature_value: 2, id: 3 },
  { feature: 'Debt Ratio', shap_value: 0.9, feature_value: 0.2, id: 1 },
  { feature: 'Debt Ratio', shap_value: -0.9, feature_value: 0.45, id: 2 },
  { feature: 'Debt Ratio', shap_value: 0.2, feature_value: 0.32, id: 3 },
];

const beeswarmSpec: any = {
  $schema: 'https://vega.github.io/schema/vega-lite/v5.json',
  description: 'SHAP Beeswarm Plot',
  data: { name: 'table' },
  width: 'container',
  height: 340,
  background: 'transparent',
  mark: { type: 'circle', size: 70, opacity: 0.75, stroke: 'var(--color-surface-primary)', strokeWidth: 1 },
  encoding: {
    y: { field: 'feature', type: 'nominal', title: null, axis: { labelColor: '#FFFFFF', grid: false } },
    x: { field: 'shap_value', type: 'quantitative', title: 'SHAP Value (impact on model output)', axis: { labelColor: '#FFFFFF', titleColor: '#FFFFFF', gridColor: '#2D3748' } },
    color: {
      field: 'feature_value',
      type: 'quantitative',
      scale: { scheme: 'redblue', reverse: true },
      legend: { title: 'Feature Value', titleColor: '#FFFFFF', labelColor: '#FFFFFF' }
    },
    tooltip: [
      { field: 'feature', type: 'nominal', title: 'Feature' },
      { field: 'feature_value', type: 'quantitative', title: 'Value' },
      { field: 'shap_value', type: 'quantitative', title: 'SHAP Impact' },
      { field: 'id', type: 'nominal', title: 'Sample Applicant' }
    ]
  },
  config: {
    view: { stroke: 'transparent' },
    axis: { domainColor: '#2D3748', tickColor: '#2D3748' }
  }
};

export const ExplainabilityView: React.FC = () => {
  // Live What-If Applicant Simulator State
  const [income, setIncome] = useState(48000);
  const [creditScore, setCreditScore] = useState(630);
  const [debtRatio, setDebtRatio] = useState(0.42);
  const [age, setAge] = useState(64);

  // Compute live logistic probability & decision
  const simulation = useMemo(() => {
    // Normalization factors
    const normIncome = (income - 50000) / 30000;
    const normScore = (creditScore - 650) / 100;
    const normDebt = (0.35 - debtRatio) / 0.15;
    
    // Detected proxy bias penalty on Age > 60
    const agePenalty = age > 60 ? -0.55 : age < 25 ? -0.25 : 0.2;

    const logit = 0.2 + (normIncome * 1.1) + (normScore * 1.4) + (normDebt * 0.9) + agePenalty;
    const probability = 1 / (1 + Math.exp(-logit));
    const isApproved = probability >= 0.50;

    // Feature contributions
    const contributions = [
      { name: 'Credit Score', impact: normScore * 0.25, current: `${creditScore}` },
      { name: 'Income', impact: normIncome * 0.20, current: `$${income.toLocaleString()}` },
      { name: 'Debt Ratio', impact: normDebt * 0.18, current: `${(debtRatio * 100).toFixed(0)}%` },
      { name: 'Age Proxy', impact: agePenalty * 0.15, current: `${age} yrs`, isProtected: true },
    ];

    // Minimal counterfactuals
    const counterfactuals = [];
    if (!isApproved) {
      // How much income needed?
      const targetLogit = 0.05; // just above 0.50
      const incomeNeeded = Math.round(50000 + ((targetLogit - (0.2 + (normScore * 1.4) + (normDebt * 0.9) + agePenalty)) / 1.1) * 30000);
      counterfactuals.push({
        feature: 'Annual Income',
        current: `$${income.toLocaleString()}`,
        required: `> $${Math.max(income + 2000, incomeNeeded).toLocaleString()}`,
        isProtected: false,
        note: 'Income increase would cross decision threshold'
      });

      // How much debt ratio reduction needed?
      const debtTarget = Number((0.35 - ((targetLogit - (0.2 + (normIncome * 1.1) + (normScore * 1.4) + agePenalty)) / 0.9) * 0.15).toFixed(2));
      counterfactuals.push({
        feature: 'Debt-to-Income Ratio',
        current: `${(debtRatio * 100).toFixed(0)}%`,
        required: `< ${(Math.min(debtRatio - 0.05, Math.max(0.15, debtTarget)) * 100).toFixed(0)}%`,
        isProtected: false,
        note: 'Paying down revolving balance flips decision'
      });

      if (age > 60) {
        counterfactuals.push({
          feature: 'Age (Protected Attribute)',
          current: `${age} yrs`,
          required: '< 60 yrs (Illegal Discriminatory Pathway)',
          isProtected: true,
          note: 'Model penalizes applicant solely due to proxy age group'
        });
      }
    } else {
      counterfactuals.push({
        feature: 'Profile Stability',
        current: 'Approved',
        required: 'Stable against adverse flips',
        isProtected: false,
        note: 'Income and credit history provide sufficient buffer above cutoff.'
      });
    }

    return {
      probability,
      isApproved,
      contributions,
      counterfactuals
    };
  }, [income, creditScore, debtRatio, age]);

  const loadPreset = (preset: 'approved' | 'rejected' | 'borderline') => {
    if (preset === 'approved') {
      setIncome(85000);
      setCreditScore(760);
      setDebtRatio(0.22);
      setAge(38);
    } else if (preset === 'rejected') {
      setIncome(42000);
      setCreditScore(610);
      setDebtRatio(0.48);
      setAge(66);
    } else {
      setIncome(52000);
      setCreditScore(660);
      setDebtRatio(0.36);
      setAge(24);
    }
  };

  return (
    <div className={styles.container}>
      {/* Top LLM Summary Card */}
      <div className={styles.summaryCard}>
        <div className={styles.summaryHeader}>
          <Info size={20} className={styles.infoIcon} />
          <h2 className={styles.summaryTitle}>Explainability & Adverse Action Engine</h2>
        </div>
        <p className={styles.summaryText}>
          Under the <strong>Equal Credit Opportunity Act (ECOA)</strong> and <strong>EU AI Act Art. 13</strong>, credit and screening models must produce legally defensible Adverse Action notices. Calibr decomposes global SHAP attributions and simulates local counterfactual flips in real time.
        </p>
      </div>

      <div className={styles.splitCanvas}>
        {/* Left: Global SHAP Beeswarm & Live What-If Playground */}
        <div className={styles.leftPane}>
          <div className={styles.panel} id="shap-plot">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 className={styles.panelTitle}>Global Feature Attributions (SHAP)</h3>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Density of impact on model log-odds</span>
            </div>
            <div className={styles.chartWrapper}>
              <VegaEmbed 
                spec={{ ...beeswarmSpec, data: { name: 'table', values: shapData } }}
                options={{ actions: false }}
              />
            </div>
          </div>

          {/* Adverse Action Counterfactuals Table */}
          <div className={styles.panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 className={styles.panelTitle}>Adverse Action & Counterfactual Flips</h3>
              <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>
                {simulation.isApproved ? 'Candidate Approved' : 'Minimal changes required to flip rejection'}
              </span>
            </div>
            <div className={styles.tableWrapper}>
              <table className={styles.cfTable}>
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Current Value</th>
                    <th>Required Value</th>
                    <th>Regulatory Status</th>
                  </tr>
                </thead>
                <tbody>
                  {simulation.counterfactuals.map((cf, idx) => (
                    <tr key={idx} className={cf.isProtected ? styles.protectedRow : ''}>
                      <td style={{ fontWeight: 600 }}>{cf.feature}</td>
                      <td>{cf.current}</td>
                      <td className={styles.requiredCell}>{cf.required}</td>
                      <td>
                        {cf.isProtected ? (
                          <div className={styles.warningBadge}>
                            <AlertTriangle size={14} />
                            <span>Discriminatory Proxy Pathway</span>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--color-text-secondary)', fontSize: '13px' }}>{cf.note}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Interactive What-If Simulator & Local Explanation */}
        <div className={styles.rightPane}>
          <div className={styles.panel}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Sliders size={18} color="var(--color-accent-teal)" />
                <h3 className={styles.panelTitle}>Interactive "What-If" Sandbox</h3>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => loadPreset('approved')}
                  style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', backgroundColor: 'rgba(44,158,110,0.15)', color: 'var(--color-accent-teal)', border: '1px solid var(--color-accent-teal)', cursor: 'pointer' }}
                >
                  Preset: Approved
                </button>
                <button
                  onClick={() => loadPreset('rejected')}
                  style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', backgroundColor: 'rgba(229,62,62,0.15)', color: 'var(--color-accent-red)', border: '1px solid var(--color-accent-red)', cursor: 'pointer' }}
                >
                  Preset: Rejected
                </button>
                <button
                  onClick={() => loadPreset('borderline')}
                  style={{ padding: '4px 8px', fontSize: '11px', borderRadius: '4px', backgroundColor: 'rgba(246,173,85,0.15)', color: 'var(--color-accent-amber)', border: '1px solid var(--color-accent-amber)', cursor: 'pointer' }}
                >
                  Borderline
                </button>
              </div>
            </div>

            {/* Live Model Outcome Display */}
            <div style={{
              padding: '16px',
              borderRadius: '8px',
              backgroundColor: simulation.isApproved ? 'rgba(44, 158, 110, 0.12)' : 'rgba(229, 62, 62, 0.12)',
              border: `1px solid ${simulation.isApproved ? 'var(--color-accent-teal)' : 'var(--color-accent-red)'}`,
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {simulation.isApproved ? (
                    <CheckCircle2 color="var(--color-accent-teal)" size={22} />
                  ) : (
                    <XCircle color="var(--color-accent-red)" size={22} />
                  )}
                  <span style={{ fontSize: '16px', fontWeight: 700, color: simulation.isApproved ? 'var(--color-accent-teal)' : 'var(--color-accent-red)' }}>
                    Decision: {simulation.isApproved ? 'APPROVED' : 'REJECTED'}
                  </span>
                </div>
                <span style={{ fontSize: '14px', fontWeight: 600 }}>
                  Confidence: {(simulation.probability * 100).toFixed(1)}%
                </span>
              </div>
              
              {/* Progress Bar */}
              <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--color-surface-tertiary)', borderRadius: '3px', marginTop: '10px', overflow: 'hidden' }}>
                <div 
                  style={{
                    width: `${simulation.probability * 100}%`,
                    height: '100%',
                    backgroundColor: simulation.isApproved ? 'var(--color-accent-teal)' : 'var(--color-accent-red)',
                    transition: 'width 0.2s ease'
                  }} 
                />
              </div>
            </div>

            {/* Live Interactive Sliders */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '20px' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span>Annual Income:</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-accent-teal)' }}>${income.toLocaleString()}</span>
                </div>
                <input
                  type="range"
                  min="25000"
                  max="120000"
                  step="1000"
                  value={income}
                  onChange={(e) => setIncome(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span>Credit Score:</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-accent-teal)' }}>{creditScore} pts</span>
                </div>
                <input
                  type="range"
                  min="520"
                  max="820"
                  step="5"
                  value={creditScore}
                  onChange={(e) => setCreditScore(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span>Debt-to-Income Ratio:</span>
                  <span style={{ fontWeight: 600, color: 'var(--color-accent-teal)' }}>{(debtRatio * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.10"
                  max="0.65"
                  step="0.01"
                  value={debtRatio}
                  onChange={(e) => setDebtRatio(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    Applicant Age:
                    {age > 60 && <ShieldAlert size={14} color="var(--color-accent-red)" />}
                  </span>
                  <span style={{ fontWeight: 600, color: age > 60 ? 'var(--color-accent-red)' : 'var(--color-accent-teal)' }}>
                    {age} years {age > 60 ? '(Proxy Risk)' : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min="18"
                  max="78"
                  step="1"
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  style={{ width: '100%', cursor: 'pointer' }}
                />
              </div>
            </div>

            {/* Local Feature Impact Breakdown */}
            <h4 style={{ fontSize: '13px', fontWeight: 600, marginBottom: '10px' }}>
              Local Decision Decomposition (LIME/SHAP Approximation)
            </h4>
            <div className={styles.limeBarChart}>
              {simulation.contributions.map((bar, i) => (
                <div key={i} className={styles.limeBarRow}>
                  <span className={styles.limeBarLabel}>
                    {bar.name} ({bar.current})
                  </span>
                  <div className={styles.limeBarTrack}>
                    <div 
                      className={styles.limeBarFill} 
                      style={{ 
                        width: `${Math.min(100, Math.abs(bar.impact) * 320)}%`,
                        backgroundColor: bar.impact >= 0 ? 'var(--color-accent-teal)' : 'var(--color-accent-red)',
                        marginLeft: bar.impact < 0 ? 'auto' : 0,
                        marginRight: bar.impact > 0 ? 'auto' : 0,
                      }}
                    />
                  </div>
                  <span className={styles.limeBarValue} style={{ color: bar.impact >= 0 ? 'var(--color-accent-teal)' : 'var(--color-accent-red)' }}>
                    {bar.impact > 0 ? `+${bar.impact.toFixed(2)}` : bar.impact.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
