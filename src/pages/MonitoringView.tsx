import React, { useState } from 'react';
import { VegaEmbed } from 'react-vega';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid, Legend } from 'recharts';
import { FileDown, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import styles from './MonitoringView.module.css';

const timeSeriesData = [
  { deployId: 'v1.0', date: 'Jan 01', spd: -0.05, eoo: 0.08, di: 0.95 },
  { deployId: 'v1.1', date: 'Feb 15', spd: -0.08, eoo: 0.10, di: 0.92 },
  { deployId: 'v1.2', date: 'Mar 10', spd: -0.10, eoo: 0.12, di: 0.88 },
  { deployId: 'v1.2.1', date: 'Apr 05', spd: -0.12, eoo: 0.13, di: 0.85 },
  { deployId: 'v1.2.4', date: 'May 20', spd: -0.15, eoo: 0.12, di: 0.82 },
];

const radarSpec: any = {
  $schema: "https://vega.github.io/schema/vega-lite/v5.json",
  description: "Drift Radar Chart",
  width: "container",
  height: 300,
  background: "transparent",
  layer: [
    {
      data: {
        values: [
          { dimension: "Feature Drift", val: 0.2, type: "Baseline" },
          { dimension: "Label Drift", val: 0.1, type: "Baseline" },
          { dimension: "Group Rep Drift", val: 0.15, type: "Baseline" },
          { dimension: "Pred Distrib", val: 0.3, type: "Baseline" },
          { dimension: "Score Calib", val: 0.25, type: "Baseline" },
          { dimension: "Fairness Drift", val: 0.1, type: "Baseline" },
          { dimension: "Feature Drift", val: 0.45, type: "Current" },
          { dimension: "Label Drift", val: 0.12, type: "Current" },
          { dimension: "Group Rep Drift", val: 0.2, type: "Current" },
          { dimension: "Pred Distrib", val: 0.5, type: "Current" },
          { dimension: "Score Calib", val: 0.3, type: "Current" },
          { dimension: "Fairness Drift", val: 0.6, type: "Current" }
        ]
      },
      mark: { type: "line", point: true, strokeWidth: 2 },
      encoding: {
        theta: { field: "dimension", type: "nominal", title: null, axis: { labelColor: '#FFFFFF' } },
        radius: { field: "val", type: "quantitative", scale: { type: "linear", zero: true, domain: [0, 1] }, axis: null },
        color: { 
          field: "type", 
          type: "nominal", 
          scale: { range: ["var(--color-surface-tertiary)", "var(--color-accent-teal)"] },
          legend: { title: null, labelColor: '#FFFFFF' }
        }
      }
    }
  ],
  config: {
    view: { stroke: 'transparent' },
    axis: { domain: false, tickColor: '#2D3748', grid: true, gridColor: '#2D3748' }
  }
};

const complianceChecklist = [
  { id: 'c1', clause: 'GDPR Art. 22 (Automated Decision Making)', status: 'Met', metric: 'Individual Fairness' },
  { id: 'c2', clause: 'EU AI Act Art. 13 (Transparency)', status: 'Marginal', metric: 'Explanation Completeness' },
  { id: 'c3', clause: 'EEOC 4/5ths Rule (Disparate Impact)', status: 'Violation', metric: 'DI = 0.82 (< 0.80 margin)' },
];

export const MonitoringView: React.FC = () => {
  const [selectedClause, setSelectedClause] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const exportPDF = async () => {
    setIsExporting(true);
    const element = document.getElementById('audit-report-content');
    if (element) {
      const canvas = await html2canvas(element, { backgroundColor: '#0F1117' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('XAI_Bias_Audit_Report.pdf');
    }
    setIsExporting(false);
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'Met': return <CheckCircle2 size={18} color="var(--color-accent-teal)" />;
      case 'Marginal': return <AlertTriangle size={18} color="var(--color-accent-amber)" />;
      case 'Violation': return <XCircle size={18} color="var(--color-accent-red)" />;
      default: return null;
    }
  };

  return (
    <div className={styles.container} id="audit-report-content">
      
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Production Monitoring & Compliance</h2>
          <p className={styles.subtitle}>Track fairness metrics over time and assess regulatory compliance.</p>
        </div>
        <button 
          className={styles.exportBtn} 
          onClick={exportPDF}
          disabled={isExporting}
        >
          <FileDown size={18} />
          {isExporting ? 'Generating PDF...' : 'Generate Audit Report'}
        </button>
      </div>

      <div className={styles.grid}>
        
        {/* Left Col: Charts */}
        <div className={styles.chartsCol}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Fairness Metrics Over Time</h3>
            <div className={styles.chartWrapper}>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={timeSeriesData} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2D3748" vertical={false} />
                  <XAxis dataKey="deployId" stroke="#6B7280" />
                  <YAxis stroke="#6B7280" />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'var(--color-surface-tertiary)', borderColor: 'var(--border-color)', borderRadius: '4px' }}
                  />
                  <Legend />
                  <ReferenceLine y={-0.1} label={{ value: 'Warning Threshold', fill: 'var(--color-accent-amber)', fontSize: 12, position: 'insideTopLeft' }} stroke="var(--color-accent-amber)" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="spd" name="SPD" stroke="var(--color-accent-teal)" strokeWidth={2} />
                  <Line type="monotone" dataKey="di" name="Disparate Impact" stroke="var(--color-accent-red)" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Data & Fairness Drift Radar</h3>
            <div className={styles.chartWrapper}>
               <VegaEmbed spec={radarSpec} options={{ actions: false }} />
            </div>
          </div>
        </div>

        {/* Right Col: Compliance Checklist */}
        <div className={styles.complianceCol}>
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Compliance Assessment</h3>
            <div className={styles.checklist}>
              {complianceChecklist.map((item) => (
                <div 
                  key={item.id} 
                  className={`${styles.checklistItem} ${selectedClause === item.id ? styles.selectedItem : ''}`}
                  onClick={() => setSelectedClause(selectedClause === item.id ? null : item.id)}
                >
                  <div className={styles.clauseHeader}>
                    {getStatusIcon(item.status)}
                    <span className={styles.clauseName}>{item.clause}</span>
                  </div>
                  
                  {selectedClause === item.id && (
                    <div className={styles.clauseDetails}>
                      <span className={styles.metricLabel}>Determining Metric:</span>
                      <span className={styles.metricValue}>{item.metric}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
