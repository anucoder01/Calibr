import React, { useRef, useState } from 'react';
import { Clock3, Trash2, SlidersHorizontal, Save } from 'lucide-react';
import { useData } from '../contexts/useData';
import { useSettings } from '../contexts/useSettings';

const panel: React.CSSProperties = { background: 'var(--color-surface-secondary)', border: '1px solid var(--border-color)', borderRadius: 10, padding: 20, marginBottom: 18 };
const input: React.CSSProperties = { width: 90, padding: '7px 9px', borderRadius: 6, border: '1px solid var(--border-color)', background: 'var(--color-surface-tertiary)' };

export const AuditHistoryView: React.FC = () => {
  const { audits, saveAudit, deleteAudit, datasetName, rawData, columns, schema, fairnessResult, setUploadedData, importAudits, updateReferenceGroup } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [bundleError, setBundleError] = useState('');
  const { thresholds, updateThreshold } = useSettings();
  const fields: Array<{ id: 'spd' | 'di' | 'eo' | 'ind'; name: string; step: number; min: number; max: number; scale?: number }> = [
    { id: 'spd', name: 'Statistical parity gap (max)', step: .01, min: .01, max: .5 },
    { id: 'di', name: 'Disparate impact ratio (min)', step: .01, min: .5, max: 1, },
    { id: 'eo', name: 'Equal opportunity gap (max)', step: .01, min: .01, max: .5 },
    { id: 'ind', name: 'Individual fairness score (min)', step: 1, min: 50, max: 100 },
  ];
  return <div style={{ maxWidth: 1050, margin: '0 auto', padding: 24 }}>
    <h1 style={{ fontSize: 24, marginBottom: 6 }}>Audit history</h1>
    <p style={{ color: 'var(--color-text-secondary)', marginBottom: 20 }}>Save point-in-time results for this dataset and compare them with later audits.</p>
    <section style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}><SlidersHorizontal size={18} color="var(--color-accent-teal)"/><h2 style={{ fontSize: 16 }}>Fairness thresholds</h2></div>
      <p style={{ color: 'var(--color-text-secondary)', fontSize: 13, marginBottom: 14 }}>Thresholds are saved in this browser and update the dashboard metric statuses.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(210px,1fr))', gap: 12 }}>
        {fields.map(f => <label key={f.id} style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--color-text-secondary)' }}>{f.name}<input style={input} type="number" min={f.min} max={f.max} step={f.step} value={thresholds[f.id]} onChange={e => updateThreshold(f.id, Math.min(f.max, Math.max(f.min, Number(e.target.value))))}/></label>)}
      </div>
    </section>
    <section style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div><h2 style={{ fontSize: 16 }}>Saved audits</h2><p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{datasetName} · stored locally in this browser</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => { const blob = new Blob([JSON.stringify({ format: 'calibr-audit-bundle', version: 1, exportedAt: new Date().toISOString(), audits, thresholds, referenceGroup: fairnessResult.referenceGroup, dataset: { name: datasetName, rows: rawData, columns, schema }, currentMetrics: fairnessResult.metrics }, null, 2)], { type: 'application/json' }); const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'calibr-audit-bundle.json'; link.click(); URL.revokeObjectURL(link.href); }} style={{ padding: '9px 13px', borderRadius: 6, border: '1px solid var(--border-color)' }}>Export reproducible bundle</button>
          <button onClick={() => fileRef.current?.click()} style={{ padding: '9px 13px', borderRadius: 6, border: '1px solid var(--border-color)' }}>Import bundle</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={async event => { const file = event.target.files?.[0]; if (!file) return; try { const parsed = JSON.parse(await file.text()); const items = Array.isArray(parsed) ? parsed : parsed.audits; if (!Array.isArray(items)) throw new Error('Bundle must contain an audits array.'); if (parsed.dataset?.rows && parsed.dataset?.columns && parsed.dataset?.schema) setUploadedData(parsed.dataset.rows, parsed.dataset.columns, parsed.dataset.schema, parsed.dataset.name); if (parsed.thresholds) (Object.keys(parsed.thresholds) as Array<keyof typeof thresholds>).forEach(key => { if (typeof parsed.thresholds[key] === 'number') updateThreshold(key, parsed.thresholds[key]); }); if (typeof parsed.referenceGroup === 'string') updateReferenceGroup(parsed.referenceGroup); importAudits(items); setBundleError(''); } catch (error) { setBundleError(error instanceof Error ? error.message : 'Could not import bundle.'); } finally { event.target.value = ''; } }} />
          <button onClick={saveAudit} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 13px', borderRadius: 6, background: 'var(--color-accent-teal)', color: '#fff', fontWeight: 600 }}><Save size={16}/>Save current audit</button>
        </div>
      </div>
      {bundleError && <p role="alert" style={{ color: 'var(--color-accent-red)', marginTop: 10 }}>{bundleError}</p>}
    </section>
    {!audits.length ? <div style={{ ...panel, textAlign: 'center', color: 'var(--color-text-secondary)' }}>No saved audits yet. Save the current results to start a history.</div> : audits.map((audit, index) => {
      const previous = audits[index + 1];
      return <article key={audit.id} style={panel}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div><h3 style={{ fontSize: 15 }}>{audit.datasetName}</h3><p style={{ color: 'var(--color-text-secondary)', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5, marginTop: 4 }}><Clock3 size={13}/>{new Date(audit.date).toLocaleString()} · {audit.records.toLocaleString()} rows · Score {audit.score.toFixed(1)}</p></div>
          <button aria-label="Delete saved audit" title="Delete saved audit" onClick={() => deleteAudit(audit.id)} style={{ color: 'var(--color-text-secondary)', padding: 5 }}><Trash2 size={16}/></button>
        </header>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 8, marginTop: 14 }}>
          {audit.metrics.map(metric => { const before = previous?.metrics.find(m => m.id === metric.id)?.value; const delta = before === undefined ? undefined : metric.value - before; return <div key={metric.id} style={{ padding: 10, borderRadius: 6, background: 'var(--color-surface-tertiary)' }}><div style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{metric.name}</div><strong>{metric.value.toFixed(metric.id === 'ind' ? 1 : 3)}</strong>{delta !== undefined && <span style={{ marginLeft: 8, fontSize: 11, color: delta === 0 ? 'var(--color-text-secondary)' : 'var(--color-accent-teal)' }}>Δ {delta > 0 ? '+' : ''}{delta.toFixed(metric.id === 'ind' ? 1 : 3)} vs older audit</span>}</div>; })}
        </div>
      </article>;
    })}
  </div>;
};
