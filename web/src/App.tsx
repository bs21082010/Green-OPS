import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ResourcesPage } from './pages/ResourcesPage.js';
import { ReportsPage } from './pages/ReportsPage.js';
import { GuardrailsPage } from './pages/GuardrailsPage.js';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/guardrails" element={<GuardrailsPage />} />
      </Route>
    </Routes>
  );
}
