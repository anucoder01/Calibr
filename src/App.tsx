import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { DashboardView } from './pages/DashboardView';
import { UploadView } from './pages/UploadView';
import { ExplainabilityView } from './pages/ExplainabilityView';
import { MitigationWorkshop } from './pages/MitigationWorkshop';
import { MonitoringView } from './pages/MonitoringView';
import './index.css';

import { DataProvider } from './contexts/DataContext';
import { SettingsProvider } from './contexts/SettingsContext';

function App() {
  return (
    <DataProvider>
      <SettingsProvider>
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
      </SettingsProvider>
    </DataProvider>
  );
}

export default App;
