import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardView } from './pages/DashboardView';
import { UploadView } from './pages/UploadView';
import { ExplainabilityView } from './pages/ExplainabilityView';
import { MitigationWorkshop } from './pages/MitigationWorkshop';
import { MonitoringView } from './pages/MonitoringView';
import './index.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<DashboardView />} />
          <Route path="upload" element={<UploadView />} />
          <Route path="explain" element={<ExplainabilityView />} />
          <Route path="mitigation" element={<MitigationWorkshop />} />
          <Route path="monitoring" element={<MonitoringView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
