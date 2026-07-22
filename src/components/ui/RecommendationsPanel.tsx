import React, { useState, useMemo } from 'react';
import { Lightbulb, CheckCircle2, AlertOctagon, AlertTriangle, ArrowRight, Check } from 'lucide-react';
import type { MetricData } from './MetricCard';
import type { PulseGroup } from './FairnessPulse';
import { useSettings } from '../../contexts/SettingsContext';
import styles from './RecommendationsPanel.module.css';

interface Recommendation {
  id: string;
  priority: 'critical' | 'warning';
  trigger: string; // Which metric/condition triggered this
  title: string;
  description: string;
  actionLabel: string;
  actionLink?: string; // internal route e.g. '/upload'
  effortLevel: 'Low' | 'Medium' | 'High';
}

interface RecommendationsPanelProps {
  metrics: MetricData[];
  pulseGroups: PulseGroup[];
  rawDataLength: number;
}

function generateRecommendations(
  metrics: MetricData[],
  pulseGroups: PulseGroup[],
  rawDataLength: number
): Recommendation[] {
  const recs: Recommendation[] = [];

  const redMetrics = metrics.filter(m => m.threshold === 'red');
  const amberMetrics = metrics.filter(m => m.threshold === 'amber');
  const lowestGroup = pulseGroups.length > 0 ? [...pulseGroups].sort((a, b) => a.score - b.score)[0] : null;

  // Critical: any RED metric
  redMetrics.forEach(m => {
    recs.push({
      id: `red-${m.id}`,
      priority: 'critical',
      trigger: m.name,
      title: `Fix critical bias in "${m.name}"`,
      description: `This metric has crossed a critical threshold. You should halt any new model deployments and investigate the root cause before proceeding. Start by inspecting which demographic group is most affected in the heatmap below.`,
      actionLabel: 'View Mitigation Options',
      actionLink: '/mitigation',
      effortLevel: 'High',
    });
  });

  // Warning: SPD is amber
  const spd = metrics.find(m => m.id === 'spd');
  if (spd && spd.threshold === 'amber') {
    recs.push({
      id: 'warn-spd',
      priority: 'warning',
      trigger: 'Statistical Parity Difference',
      title: 'Acceptance rate gap detected between groups',
      description: `One group is being approved at a noticeably different rate. This is often caused by imbalanced training data. Check if the represented group proportions in your dataset match real-world population proportions.`,
      actionLabel: 'Re-upload & Check Data',
      actionLink: '/upload',
      effortLevel: 'Medium',
    });
  }

  // Warning: Equalized Odds is amber
  const eoo = metrics.find(m => m.id === 'eoo');
  if (eoo && eoo.threshold === 'amber') {
    recs.push({
      id: 'warn-eoo',
      priority: 'warning',
      trigger: 'Equalized Odds Difference',
      title: 'Model error rate differs between groups',
      description: `The model is making more mistakes for one demographic than another. This often happens when proxy features (e.g., zip code, job title) indirectly encode protected attributes like race or income. Try removing or transforming these features.`,
      actionLabel: 'Explore Explainability',
      actionLink: '/explain',
      effortLevel: 'Medium',
    });
  }

  // Warning: Individual Fairness is amber or red
  const ind = metrics.find(m => m.id === 'ind');
  if (ind && (ind.threshold === 'amber' || ind.threshold === 'red')) {
    recs.push({
      id: 'warn-ind',
      priority: 'warning',
      trigger: 'Individual Fairness',
      title: 'Similar people are getting different outcomes',
      description: `Two applicants with nearly identical profiles are receiving different decisions. This is a sign of model instability or over-reliance on a single noisy feature. Consider smoothing predictions or applying a fairness constraint during training.`,
      actionLabel: 'Run Mitigation Workshop',
      actionLink: '/mitigation',
      effortLevel: 'High',
    });
  }

  // Data size warning: low data for a group
  if (rawDataLength > 0 && rawDataLength < 500) {
    recs.push({
      id: 'warn-data-size',
      priority: 'warning',
      trigger: 'Dataset Size',
      title: `Your dataset is small (${rawDataLength} records)`,
      description: `With fewer than 500 records, fairness metrics can be unreliable due to statistical noise. Collecting more data — especially for the smallest demographic group — is the single most impactful thing you can do before running algorithmic mitigation.`,
      actionLabel: 'Upload More Data',
      actionLink: '/upload',
      effortLevel: 'Low',
    });
  }

  // Underrepresented group warning
  if (lowestGroup && lowestGroup.score < 60) {
    recs.push({
      id: 'warn-group-score',
      priority: rawDataLength > 0 && rawDataLength < 200 ? 'critical' : 'warning',
      trigger: `Group: ${lowestGroup.name}`,
      title: `"${lowestGroup.name}" has low fairness coverage`,
      description: `This group has a fairness score of ${lowestGroup.score.toFixed(0)}/100 — the lowest in your audit. Before applying model-level fixes, verify that this group has enough training examples. Algorithmic fixes on sparse data often backfire.`,
      actionLabel: 'Investigate in Heatmap',
      effortLevel: 'Medium',
    });
  }

  // All good fallback — no recs if everything is green
  return recs;
}

export const RecommendationsPanel: React.FC<RecommendationsPanelProps> = ({
  metrics,
  pulseGroups,
  rawDataLength,
}) => {
  const { isPlainEnglishMode } = useSettings();
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  const recommendations = useMemo(
    () => generateRecommendations(metrics, pulseGroups, rawDataLength),
    [metrics, pulseGroups, rawDataLength]
  );

  const toggleChecked = (id: string) => {
    setCheckedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const criticalCount = recommendations.filter(r => r.priority === 'critical').length;
  const warningCount = recommendations.filter(r => r.priority === 'warning').length;

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div
          className={styles.panelIcon}
          style={{
            background:
              criticalCount > 0
                ? 'rgba(229,62,62,0.15)'
                : warningCount > 0
                ? 'rgba(246,173,85,0.15)'
                : 'rgba(44,158,110,0.15)',
          }}
        >
          <Lightbulb
            size={18}
            color={
              criticalCount > 0
                ? 'var(--color-accent-red)'
                : warningCount > 0
                ? 'var(--color-accent-amber)'
                : 'var(--color-accent-teal)'
            }
          />
        </div>
        <div>
          <h3 className={styles.panelTitle}>
            {isPlainEnglishMode ? 'What Should You Do Next?' : 'Recommended Next Steps'}
          </h3>
          <p className={styles.panelSubtitle}>
            {recommendations.length === 0
              ? 'All metrics are within acceptable ranges.'
              : `${criticalCount} critical · ${warningCount} warnings · ${checkedIds.size} resolved`}
          </p>
        </div>
      </div>

      {recommendations.length === 0 ? (
        <div className={styles.allGood}>
          <CheckCircle2 size={20} color="var(--color-accent-teal)" />
          <p className={styles.allGoodText}>
            {isPlainEnglishMode
              ? 'Great news — your model looks fair! No immediate action is required. Keep monitoring for drift over time.'
              : 'No actionable recommendations at this time. All fairness metrics are within acceptable thresholds.'}
          </p>
        </div>
      ) : (
        <div className={styles.recommendationList}>
          {recommendations.map((rec, i) => {
            const isChecked = checkedIds.has(rec.id);
            return (
              <div
                key={rec.id}
                className={`${styles.recommendationItem} ${styles[`priority-${rec.priority}`]}`}
                style={{ opacity: isChecked ? 0.5 : 1, transition: 'opacity 0.2s' }}
              >
                {/* Checkmark to mark as resolved */}
                <div
                  className={`${styles.checkmark} ${isChecked ? styles.checked : ''}`}
                  onClick={() => toggleChecked(rec.id)}
                  title="Mark as resolved"
                >
                  {isChecked && <Check size={11} color="white" strokeWidth={3} />}
                </div>

                {/* Step number badge */}
                <div
                  className={styles.stepNumber}
                  style={{
                    background:
                      rec.priority === 'critical'
                        ? 'rgba(229,62,62,0.15)'
                        : 'rgba(246,173,85,0.15)',
                    color:
                      rec.priority === 'critical'
                        ? 'var(--color-accent-red)'
                        : 'var(--color-accent-amber)',
                  }}
                >
                  {rec.priority === 'critical' ? (
                    <AlertOctagon size={13} />
                  ) : (
                    <AlertTriangle size={13} />
                  )}
                </div>

                <div className={styles.stepContent}>
                  <p className={styles.stepTitle}>{rec.title}</p>
                  <p className={styles.stepDescription}>{rec.description}</p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {rec.actionLink ? (
                      <a
                        href={rec.actionLink}
                        className={styles.stepAction}
                        style={{
                          background:
                            rec.priority === 'critical'
                              ? 'rgba(229,62,62,0.15)'
                              : 'rgba(246,173,85,0.12)',
                          color:
                            rec.priority === 'critical'
                              ? 'var(--color-accent-red)'
                              : 'var(--color-accent-amber)',
                        }}
                      >
                        {rec.actionLabel}
                        <ArrowRight size={12} />
                      </a>
                    ) : (
                      <span
                        className={styles.stepAction}
                        style={{
                          background: 'rgba(246,173,85,0.12)',
                          color: 'var(--color-accent-amber)',
                        }}
                      >
                        {rec.actionLabel}
                      </span>
                    )}

                    <span className={styles.stepMeta}>
                      Effort:{' '}
                      <strong
                        style={{
                          color:
                            rec.effortLevel === 'Low'
                              ? 'var(--color-accent-teal)'
                              : rec.effortLevel === 'Medium'
                              ? 'var(--color-accent-amber)'
                              : 'var(--color-accent-red)',
                        }}
                      >
                        {rec.effortLevel}
                      </strong>
                      &nbsp;·&nbsp;Triggered by:{' '}
                      <em>{rec.trigger}</em>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
