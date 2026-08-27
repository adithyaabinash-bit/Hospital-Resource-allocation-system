/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ScenarioProvider } from './store/ScenarioContext';
import { OptimizationProvider } from './store/OptimizationContext';
import { NumericalSystemProvider } from './store/NumericalSystemContext';
import { AuthProvider, useAuth } from './store/AuthContext';

import Dashboard from './pages/Dashboard';
import ScenarioBuilder from './pages/ScenarioBuilder';
import Optimization from './pages/Optimization';
import AllocationResults from './pages/AllocationResults';
import NumericalSystem from './pages/NumericalSystem';
import SolverLab from './pages/SolverLab';
import Convergence from './pages/Convergence';
import Stability from './pages/Stability';
import Sensitivity from './pages/Sensitivity';
import SolverComparison from './pages/SolverComparison';
import ScenarioComparison from './pages/ScenarioComparison';
import MatrixExplorer from './pages/MatrixExplorer';
import { ResearchExperiments, Reports, SettingsPage } from './pages/Research';
import Login from './pages/Login';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <ScenarioProvider>
        <OptimizationProvider>
          <NumericalSystemProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route 
                  path="/" 
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="scenario-builder" element={<ScenarioBuilder />} />
                  <Route path="optimization" element={<Optimization />} />
                  <Route path="allocation-results" element={<AllocationResults />} />
                  
                  <Route path="numerical-system" element={<NumericalSystem />} />
                  <Route path="solver-lab" element={<SolverLab />} />
                  <Route path="convergence" element={<Convergence />} />
                  <Route path="stability" element={<Stability />} />
                  <Route path="sensitivity" element={<Sensitivity />} />
                  <Route path="solver-comparison" element={<SolverComparison />} />
                  <Route path="scenario-comparison" element={<ScenarioComparison />} />
                  <Route path="matrix-explorer" element={<MatrixExplorer />} />
                  
                  <Route path="research-experiments" element={<ResearchExperiments />} />
                  <Route path="reports" element={<Reports />} />
                  <Route path="settings" element={<SettingsPage />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </NumericalSystemProvider>
        </OptimizationProvider>
      </ScenarioProvider>
    </AuthProvider>
  );
}
