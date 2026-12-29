# Calibr: system architecture and implementation

## What the system does

Calibr is a client-side React application with a small local Node.js inference adapter. Users load a CSV, assign semantic roles to columns, and inspect fairness metrics, demographic subgroups, model explanations, mitigation options, drift comparisons, and saved audit reports.

Most data analysis runs in the browser. The adapter only forwards a user-selected batch to a model endpoint and returns predictions. Audit history and settings are kept in browser `localStorage`; dataset rows are not automatically uploaded to a Calibr service.

## Architecture

```mermaid
flowchart LR
  CSV[CSV file] --> UI[React and TypeScript UI]
  UI --> MAP[Schema role mapping]
  MAP --> DATA[DataContext: active rows, schema, audit history]
  DATA --> ENGINE[Fairness analysis engine]
  ENGINE --> DASH[Dashboard and subgroup explorer]
  ENGINE --> EXPLAIN[Logistic surrogate explainability]
  ENGINE --> MITIGATE[Threshold and mitigation workshop]
  ENGINE --> MONITOR[Monitoring and audit certificate]
  UI -->|POST /api/infer| ADAPTER[Local Node adapter]
  ADAPTER -->|POST JSON rows and optional Bearer token| MODEL[User model endpoint]
  MODEL -->|one scalar result per input row| ADAPTER
  ADAPTER --> UI
  AUDITS[Browser localStorage] --> DATA
  CLI[calibr-check CLI] --> ENGINE
```

### Frontend and state

- `src/App.tsx` defines the routed workspace.
- `DataProvider` owns the current rows, schema, dataset name, saved audit summaries, and selected reference group.
- `SettingsProvider` owns fairness thresholds and persists them in the browser.
- The CSV upload flow uses Papa Parse, detects likely column roles, and lets users review the mappings before starting an audit.
- `fairnessEngine.ts` is the shared implementation for dashboard metrics and the CI command.

### Column roles

| Role | Meaning |
| --- | --- |
| Feature | Input field; used for subgroup proxy and individual consistency analysis, and as a candidate for the explainability surrogate when numeric. |
| Ground truth | Observed binary outcome. Needed with predictions for error metrics and with scores for Brier/calibration metrics. |
| Prediction | Binary model output. Used for selection rates and, with ground truth, confusion statistics. |
| Score | Model probability between 0 and 1. A 0.5 cutoff is used for default binary decisions. Also enables Brier scores and calibration bins. |
| Protected | Demographic grouping attribute. The first mapped protected attribute is the primary reference for aggregate SPD and DI. |
| Identifier | Record identifier, excluded from feature analysis. |
| Exclude | Field omitted from the analysis roles. |

## Fairness analysis

For each protected-attribute cohort, Calibr calculates group count, favorable selection count/rate, Wilson 95% selection-rate interval, confusion counts, TPR, FPR, FNR, and precision when ground truth and predictions are both available. A mapped score plus ground truth also produces Brier score and ten equal-width calibration bins per cohort.

Aggregate statistical parity difference and disparate impact compare the lowest-selection-rate group against the selected reference group for the first protected attribute. The default reference is the highest-selection-rate group. The dashboard lets users select another value. Equal opportunity difference is the range of group TPRs; equalized odds is the larger of the TPR range and FPR range. These error metrics are unavailable unless the required ground-truth/prediction columns are mapped.

Per-cohort disparity p-values use a two-proportion z-test against that attribute's reference cohort. Cohorts get an “Insufficient” warning when the sample is small or the ground-truth positive/negative counts are too low. This warning is a simple safeguard, not a formal power calculation. Wilson intervals and the z-test do not replace a study-specific statistical review.

The intersectional explorer crosses the first two protected attributes. The proxy-correlation output is a screening heuristic; it should be treated as a prompt for follow-up analysis rather than evidence of causality.

## Model inference adapter

Run the combined local frontend and adapter with:

```sh
npm run dev:full
```

`server/dev.mjs` starts Vite and `server/index.mjs`. Vite proxies `/api` to the adapter on `127.0.0.1:8787`. The adapter exposes `GET /api/health` and `POST /api/infer`.

The browser sends the adapter an endpoint URL, deployment name, optional bearer token, and up to 5,000 input rows. The adapter calls the user endpoint with:

```json
{
  "model": "deployment name",
  "inputs": [{ "feature_a": 1, "feature_b": "value" }]
}
```

Responses may be an array or an object containing `predictions`, `results`, or `data`. Each row result must be a scalar or an object with one of `prediction`, `label`, `output`, `score`, or `probability`. The response count must match the input row count. Calibr maps returned values to `model_prediction` and returns the data to the browser audit.

The adapter has a 12 MB request limit, a 30-second timeout, rejects redirects, and blocks private/local endpoint names and addresses by default. `ALLOW_PRIVATE_ENDPOINTS=true` allows trusted local model endpoints. Keep the adapter bound to localhost unless it is deployed behind an authenticated service boundary. The API token is forwarded for the request and is not stored by the adapter.

In production, the static frontend needs a deployment-specific reverse proxy or equivalent route for `/api` to the adapter. The Vite proxy is a development configuration only.

## Monitoring, history, and bundles

Saved audit snapshots live in `localStorage` and supply the monitoring time series. Baseline drift comparison accepts a second CSV and compares it with the active dataset. Current drift dimensions include feature PSI, numeric KS distance, label distribution shift, protected-group mix shift, prediction mix shift, and SPD change. Categorical comparisons use Jensen–Shannon divergence. The radar values are normalized for display; inspect the displayed raw indexes as well as the plot.

Audit bundle export includes the active dataset rows, column mappings, current metrics, thresholds, selected reference group, and saved audit summaries. Import restores the dataset and settings. Bundles can contain sensitive records; share them only with intended recipients.

Monitoring computes SHA-256 over a canonical JSON representation of every active row. The PDF includes this dataset fingerprint. A hash detects changes only when compared with a trusted copy; it does not itself sign the report or establish who produced it.

## Explainability and mitigation

Explainability fits a regularized logistic surrogate to numeric feature columns and the mapped target or prediction labels. Its coefficients and what-if scores explain the fitted surrogate, not a proprietary model's internal behavior. Applicant reason notices are JSON exports of surrogate contributions and are not legal determinations.

The threshold optimizer evaluates score cutoffs from 0.05 through 0.95, calculates accuracy/precision/recall, TPR/FPR and disparate-impact values, plots group threshold curves, and marks non-dominated accuracy/DI points. Global and per-group cutoffs can be adjusted and exported to `thresholds.json`. This policy file is a starting point for an inference service; Calibr does not deploy it.

The pre-processing reweighing view computes sample weights. Other mitigation options and their impact previews are exploratory; validate any mitigation against a trained model and the relevant domain requirements.

## CI fairness gate

The CLI imports the same TypeScript engine using Node's experimental type stripping. Node.js 22.6+ is required for this command.

```sh
npm run calibr-check -- --csv applicants.csv \
  --target approved \
  --prediction model_prediction \
  --score approval_probability \
  --protected age_group,ethnicity \
  --min-di 0.80 \
  --max-spd 0.05 \
  --format markdown
```

Output defaults to JSON; `--format markdown` emits a compact PR-friendly summary. The command exits with status 1 when a configured gate fails. Add it to CI after installing dependencies, for example as a GitHub Actions step. Thresholds are CLI options and should be chosen for the application.

## Development commands

```sh
npm run dev:full      # frontend and local inference adapter
npm run dev           # frontend only
npm run server        # adapter only
npm run build         # TypeScript and production frontend build
npm run lint          # Oxlint
npm run calibr-check -- --help
```

## License notes

The Calibr source code is distributed under the MIT License in `LICENSE`. Third-party packages retain their own licenses; the top-level dependency metadata includes MIT, Apache-2.0, BSD-3-Clause, and ISC packages. Review the full dependency tree and any externally supplied model endpoint terms before redistribution or deployment.
