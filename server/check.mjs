import { readFile } from 'node:fs/promises';
import Papa from 'papaparse';
import { computeFairnessAnalysis } from '../src/utils/fairnessEngine.ts';

const args = process.argv.slice(2);
const options = {};
for (let index = 0; index < args.length; index++) {
  const key = args[index];
  if (key.startsWith('--')) {
    const next = args[index + 1];
    options[key.slice(2)] = next && !next.startsWith('--') ? next : true;
    if (next && !next.startsWith('--')) index++;
  }
}
if (options.help) {
  console.log('Usage: npm run calibr-check -- --csv data.csv --target label --protected group[,group] [--prediction pred] [--score probability] [--min-di 0.8] [--max-spd 0.05] [--format json|markdown]');
  process.exit(0);
}
if (!options.csv) throw new Error('Provide a CSV path with --csv.');
const csv = await readFile(options.csv, 'utf8');
const parsed = Papa.parse(csv, { header: true, dynamicTyping: true, skipEmptyLines: true });
const fatalParseError = parsed.errors.find(error => error.code !== 'UndetectableDelimiter');
if (fatalParseError) throw new Error(fatalParseError.message);
const rows = parsed.data;
if (!rows.length) throw new Error('CSV has no data rows.');
const mapping = {};
for (const column of Object.keys(rows[0])) mapping[column] = 'feature';
if (options.target) mapping[options.target] = 'target';
if (options.prediction) mapping[options.prediction] = 'prediction';
if (options.score) mapping[options.score] = 'score';
for (const column of String(options.protected || '').split(',').map(item => item.trim()).filter(Boolean)) mapping[column] = 'protected';
if (!options.protected) throw new Error('Provide at least one --protected column.');
const result = computeFairnessAnalysis(rows, mapping);
const get = id => result.metrics.find(metric => metric.id === id)?.value ?? 0;
const gates = [
  { name: 'Disparate impact', value: get('di'), operator: '>=', limit: Number(options['min-di'] ?? 0.8), passed: get('di') >= Number(options['min-di'] ?? 0.8) },
  { name: 'Statistical parity difference', value: Math.abs(get('spd')), operator: '<=', limit: Number(options['max-spd'] ?? 0.05), passed: Math.abs(get('spd')) <= Number(options['max-spd'] ?? 0.05) },
];
if (options['min-ind']) gates.push({ name: 'Individual fairness', value: get('ind'), operator: '>=', limit: Number(options['min-ind']), passed: get('ind') >= Number(options['min-ind']) });
const report = { dataset: options.csv, rows: rows.length, target: options.target || null, prediction: options.prediction || null, score: options.score || null, gates, cohorts: result.cohorts };
if (options.format === 'markdown') {
  console.log(`# Calibr fairness gate\n\n- Dataset: ${options.csv}\n- Rows: ${rows.length}\n\n| Gate | Value | Rule | Status |\n|---|---:|---:|---|\n${gates.map(gate => `| ${gate.name} | ${gate.value.toFixed(4)} | ${gate.operator} ${gate.limit} | ${gate.passed ? 'PASS' : 'FAIL'} |`).join('\n')}`);
} else console.log(JSON.stringify(report, null, 2));
if (gates.some(gate => !gate.passed)) process.exitCode = 1;

