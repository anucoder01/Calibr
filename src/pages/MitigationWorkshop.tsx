import React, { useState } from 'react';
import { Sliders, RefreshCw, CheckCircle2 } from 'lucide-react';
import { FairnessPulse, type PulseGroup } from '../components/ui/FairnessPulse';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import styles from './MitigationWorkshop.module.css';

const TABS = ['Pre-processing', 'In-processing', 'Post-processing'];

const tradeoffData = [
  { id: 1, accDrop: 0.5, fairGain: 2.1, isPareto: false },
  { id: 2, accDrop: 1.2, fairGain: 5.4, isPareto: true },
  { id: 3, accDrop: 2.5, fairGain: 8.2, isPareto: true },
  { id: 4, accDrop: 4.0, fairGain: 9.5, isPareto: true },
  { id: 5, accDrop: 1.8, fairGain: 4.5, isPareto: false },
];

const initialPulseGroups: PulseGroup[] = [
  { id: 'g1', name: 'Age: >60', score: 65 },
  { id: 'g2', name: 'Gender: Female', score: 82 },
  { id: 'g3', name: 'Race: Minority', score: 55 },
];

export const MitigationWorkshop: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [expandedCard, setExpandedCard] = useState<string | null>('reweighing');
  const [mitigationLevel, setMitigationLevel] = useState(50);
  const [isApplying, setIsApplying] = useState(false);
  
  // Calculate simulated "After" scores based on mitigation level
  const simulatedPulseGroups = initialPulseGroups.map(g => {
    // If score is low, applying mitigation boosts it
    const boost = g.score < 70 ? (mitigationLevel / 100) * 20 : (mitigationLevel / 100) * 5;
    return { ...g, score: Math.min(100, g.score + boost) };
  });
  
  const originalAggregate = 84.2;
  const simulatedAggregate = Math.min(100, originalAggregate + (mitigationLevel / 100) * 8);

  const handleApply = () => {
    setIsApplying(true);
    setTimeout(() => setIsApplying(false), 2000); // Simulate job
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
                onClick={() => setActiveTab(idx)}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className={styles.cardsContainer}>
            {/* Mock Technique Card */}
            <div className={`${styles.techniqueCard} ${expandedCard === 'reweighing' ? styles.expandedCard : ''}`}>
              <div 
                className={styles.cardHeader} 
                onClick={() => setExpandedCard(expandedCard === 'reweighing' ? null : 'reweighing')}
              >
                <div className={styles.cardTitle}>
                  <Sliders size={18} />
                  <span>Reweighing</span>
                </div>
                {expandedCard === 'reweighing' && <div className={styles.activeIndicator} />}
              </div>
              
              {expandedCard === 'reweighing' && (
                <div className={styles.cardBody}>
                  <p className={styles.techniqueDesc}>
                    Assigns different weights to training examples to ensure fairness before model training.
                  </p>
                  
                  <div className={styles.paramGroup}>
                    <div className={styles.paramHeader}>
                      <label>Mitigation Intensity</label>
                      <span>{mitigationLevel}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="100" 
                      value={mitigationLevel}
                      onChange={(e) => setMitigationLevel(Number(e.target.value))}
                      className={styles.slider}
                    />
                  </div>

                  <div className={styles.paramGroup}>
                    <label className={styles.checkboxLabel}>
                      <input type="checkbox" defaultChecked />
                      <span>Apply intersectional constraints</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Another Mock Card */}
            <div className={`${styles.techniqueCard} ${expandedCard === 'disparate' ? styles.expandedCard : ''}`}>
              <div 
                className={styles.cardHeader} 
                onClick={() => setExpandedCard(expandedCard === 'disparate' ? null : 'disparate')}
              >
                <div className={styles.cardTitle}>
                  <Sliders size={18} />
                  <span>Disparate Impact Remover</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Live Preview & Tradeoff */}
        <div className={styles.previewPane}>
          
          <div className={styles.panel}>
            <div className={styles.panelHeader}>
              <h3 className={styles.panelTitle}>Live Comparison</h3>
              <button 
                className={styles.applyBtn} 
                onClick={handleApply}
                disabled={isApplying}
              >
                {isApplying ? <RefreshCw size={16} className="animate-spin-slow" /> : <CheckCircle2 size={16} />}
                {isApplying ? 'Applying...' : 'Apply Mitigation'}
              </button>
            </div>
            
            <div className={styles.splitPreview}>
              <div className={styles.previewSide}>
                <h4 className={styles.previewLabel}>Current Model</h4>
                <FairnessPulse 
                  aggregateScore={originalAggregate} 
                  groups={initialPulseGroups} 
                  size={160} 
                />
              </div>
              
              <div className={styles.previewDivider} />
              
              <div className={styles.previewSide}>
                <h4 className={styles.previewLabel}>Predicted Impact</h4>
                <FairnessPulse 
                  aggregateScore={simulatedAggregate} 
                  groups={simulatedPulseGroups} 
                  size={160} 
                  isComputing={isApplying}
                />
              </div>
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Accuracy vs. Fairness Tradeoff</h3>
            <p className={styles.subtitle}>Select a point on the Pareto frontier to restore its configuration.</p>
            <div className={styles.tradeoffChart}>
              <ResponsiveContainer width="100%" height={220}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" />
                  <XAxis 
                    type="number" 
                    dataKey="accDrop" 
                    name="Accuracy Drop %" 
                    unit="%" 
                    stroke="#6B7280"
                    label={{ value: 'Accuracy Drop %', position: 'insideBottom', offset: -10, fill: '#6B7280' }}
                  />
                  <YAxis 
                    type="number" 
                    dataKey="fairGain" 
                    name="Fairness Gain" 
                    unit="pts" 
                    stroke="#6B7280"
                    label={{ value: 'Fairness Gain (pts)', angle: -90, position: 'insideLeft', fill: '#6B7280' }}
                  />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    contentStyle={{ backgroundColor: 'var(--color-surface-tertiary)', borderColor: 'var(--border-color)', borderRadius: '4px' }}
                  />
                  <Scatter 
                    name="Configurations" 
                    data={tradeoffData} 
                    fill="var(--color-text-secondary)"
                    shape={(props: any) => {
                      const { cx, cy, payload } = props;
                      return (
                        <circle 
                          cx={cx} cy={cy} r={6} 
                          fill={payload.isPareto ? 'var(--color-accent-teal)' : 'var(--color-surface-tertiary)'}
                          stroke={payload.isPareto ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)'}
                          strokeWidth={2}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setMitigationLevel(payload.fairGain * 10)} // Mock interaction
                        />
                      );
                    }}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
