import React, { useState, useMemo } from 'react';
import { useNumericalSystem } from '../store/NumericalSystemContext';
import { 
  solveGaussianElimination, 
  solveLU, 
  solveHouseholderQR 
} from '../engine/numerical/directSolvers';
import { MATRIX_PRESETS } from '../engine/numerical/presets';
import { SolverResultOverviewCard } from '../components/numerical/SolverResultOverviewCard';
import { GaussianEliminationView } from '../components/numerical/GaussianEliminationView';
import { LUDecompositionView } from '../components/numerical/LUDecompositionView';
import { QRFactorizationView } from '../components/numerical/QRFactorizationView';
import { SolverComparisonTable } from '../components/numerical/SolverComparisonTable';
import { SolverTestSuiteView } from '../components/numerical/SolverTestSuiteView';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  Cpu, 
  Layers, 
  Sparkles, 
  Scale, 
  FlaskConical, 
  Settings2, 
  ArrowRight,
  Database,
  RefreshCw,
  Sliders
} from 'lucide-react';
import { Link } from 'react-router-dom';

type SolverLabTab = 'comparison' | 'gaussian' | 'lu' | 'qr' | 'test_suite';

export default function SolverLab() {
  const { system, properties, loadPreset } = useNumericalSystem();
  const [activeTab, setActiveTab] = useState<SolverLabTab>('comparison');
  
  // Solver options
  const [pivotTolerance, setPivotTolerance] = useState<number>(1e-12);
  const [trackSteps, setTrackSteps] = useState<boolean>(true);

  // Compute all direct solvers on the current active system
  const solverResults = useMemo(() => {
    const opts = { pivotTolerance, trackSteps };
    const gaussian = solveGaussianElimination(system.A, system.b, opts);
    const lu = solveLU(system.A, system.b, opts);
    const qr = solveHouseholderQR(system.A, system.b, opts);

    return { gaussian, lu, qr };
  }, [system.A, system.b, pivotTolerance, trackSteps]);

  const { A, b, xVariables, rowNames } = system;
  const m = A.length;
  const n = A[0]?.length || 0;

  return (
    <div className="h-full flex flex-col space-y-6 pb-12">
      {/* Top Header & Context Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-zinc-50/80 border border-cyan-700/80 text-zinc-900 font-medium">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-zinc-900">
                  Direct Numerical Solver Laboratory
                </h1>
                <Badge variant="secondary" className="bg-zinc-100 text-zinc-700 border-zinc-300 text-xs">
                  {m}×{n} System
                </Badge>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">
                Active System: <strong className="text-zinc-800">{system.name}</strong> ({system.description})
              </p>
            </div>
          </div>
        </div>

        {/* Quick Benchmark Preset Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-zinc-50 px-3 py-1.5 rounded-lg border border-zinc-200 text-xs">
            <span className="text-zinc-500">Quick Matrix:</span>
            <select
              value={system.id}
              onChange={e => loadPreset(e.target.value)}
              className="bg-white border border-zinc-300 rounded px-2 py-1 text-xs text-zinc-800 focus:outline-none focus:border-zinc-900 font-mono"
            >
              {MATRIX_PRESETS.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.A.length}×{p.A[0]?.length})
                </option>
              ))}
            </select>
          </div>

          <Link to="/numerical-system">
            <Button variant="outline" size="sm" className="h-8 text-xs gap-1 border-zinc-300">
              <Database className="h-3.5 w-3.5 text-zinc-900 font-medium" />
              Configure System <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            onClick={() => setActiveTab('comparison')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'comparison'
                ? 'bg-cyan-500 text-zinc-950 shadow-sm font-bold'
                : 'bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            <Scale className="h-4 w-4" />
            All Solvers (Comparison)
          </button>

          <button
            onClick={() => setActiveTab('gaussian')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'gaussian'
                ? 'bg-cyan-500 text-zinc-950 shadow-sm font-bold'
                : 'bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            <Cpu className="h-4 w-4" />
            Gaussian Elimination (Step-by-Step)
          </button>

          <button
            onClick={() => setActiveTab('lu')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'lu'
                ? 'bg-cyan-500 text-zinc-950 shadow-sm font-bold'
                : 'bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            <Layers className="h-4 w-4" />
            LU Decomposition & Repeated RHS
          </button>

          <button
            onClick={() => setActiveTab('qr')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'qr'
                ? 'bg-cyan-500 text-zinc-950 shadow-sm font-bold'
                : 'bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Householder QR & Least Squares
          </button>

          <button
            onClick={() => setActiveTab('test_suite')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'test_suite'
                ? 'bg-cyan-500 text-zinc-950 shadow-sm font-bold'
                : 'bg-white text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100'
            }`}
          >
            <FlaskConical className="h-4 w-4" />
            Automated Test Suite
          </button>
        </div>

        {/* Tolerance Fine-Tuning */}
        <div className="flex items-center gap-2 text-xs text-zinc-500 bg-white px-3 py-1.5 rounded-lg border border-zinc-200 font-mono">
          <Sliders className="h-3.5 w-3.5 text-zinc-900 font-medium" />
          <span>Pivot Tol:</span>
          <select
            value={pivotTolerance}
            onChange={e => setPivotTolerance(Number(e.target.value))}
            className="bg-zinc-50 border border-zinc-300 rounded px-1.5 py-0.5 text-zinc-800 text-xs focus:outline-none"
          >
            <option value={1e-14}>1e-14 (Strict)</option>
            <option value={1e-12}>1e-12 (Standard)</option>
            <option value={1e-8}>1e-8 (Relaxed)</option>
            <option value={1e-4}>1e-4 (Coarse)</option>
          </select>
        </div>
      </div>

      {/* Tab Content Display */}
      {activeTab === 'comparison' && (
        <div className="space-y-6">
          <SolverComparisonTable
            results={solverResults}
            xVariables={xVariables}
            onSelectMethod={method => {
              if (method === 'gaussian_elimination') setActiveTab('gaussian');
              else if (method === 'lu_decomposition') setActiveTab('lu');
              else if (method === 'qr_householder') setActiveTab('qr');
            }}
          />

          <div className="grid grid-cols-1 gap-6">
            <SolverResultOverviewCard
              result={solverResults.gaussian}
              xVariables={xVariables}
              rowNames={rowNames}
            />
            <SolverResultOverviewCard
              result={solverResults.lu}
              xVariables={xVariables}
              rowNames={rowNames}
            />
            <SolverResultOverviewCard
              result={solverResults.qr}
              xVariables={xVariables}
              rowNames={rowNames}
            />
          </div>
        </div>
      )}

      {activeTab === 'gaussian' && (
        <div className="space-y-6">
          <SolverResultOverviewCard
            result={solverResults.gaussian}
            xVariables={xVariables}
            rowNames={rowNames}
          />
          <GaussianEliminationView
            result={solverResults.gaussian}
            initialA={A}
            initialB={b}
            xVariables={xVariables}
            rowNames={rowNames}
          />
        </div>
      )}

      {activeTab === 'lu' && (
        <div className="space-y-6">
          <SolverResultOverviewCard
            result={solverResults.lu}
            xVariables={xVariables}
            rowNames={rowNames}
          />
          <LUDecompositionView
            result={solverResults.lu}
            initialA={A}
            initialB={b}
            xVariables={xVariables}
            rowNames={rowNames}
          />
        </div>
      )}

      {activeTab === 'qr' && (
        <div className="space-y-6">
          <SolverResultOverviewCard
            result={solverResults.qr}
            xVariables={xVariables}
            rowNames={rowNames}
          />
          <QRFactorizationView
            result={solverResults.qr}
            initialA={A}
            initialB={b}
            xVariables={xVariables}
            rowNames={rowNames}
          />
        </div>
      )}

      {activeTab === 'test_suite' && (
        <div className="space-y-6">
          <SolverTestSuiteView />
        </div>
      )}
    </div>
  );
}
