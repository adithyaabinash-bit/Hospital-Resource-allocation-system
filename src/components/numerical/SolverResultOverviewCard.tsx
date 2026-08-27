import React, { useState } from 'react';
import { DirectSolverResult } from '../../types/solvers';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CheckCircle2, AlertTriangle, XCircle, Clock, Cpu, Activity, Info, ChevronDown, ChevronUp } from 'lucide-react';

interface SolverResultOverviewCardProps {
  result: DirectSolverResult;
  xVariables?: string[];
  rowNames?: string[];
}

export function SolverResultOverviewCard({ result, xVariables, rowNames }: SolverResultOverviewCardProps) {
  const [showDiagnostics, setShowDiagnostics] = useState(false);

  const getStatusBadge = () => {
    switch (result.status) {
      case 'success':
        return (
          <Badge variant="success" className="flex items-center gap-1">
            <CheckCircle2 className="h-3 w-3" /> Converged / Solved
          </Badge>
        );
      case 'near_singular':
        return (
          <Badge variant="warning" className="flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Ill-Conditioned / Near-Singular
          </Badge>
        );
      case 'singular':
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" /> Singular Matrix (Zero Pivot)
          </Badge>
        );
      case 'underdetermined':
        return (
          <Badge variant="warning" className="flex items-center gap-1">
            <AlertTriangle className="h-3 w-3" /> Underdetermined
          </Badge>
        );
      case 'incompatible_dimensions':
      case 'failed':
      default:
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" /> {result.status}
          </Badge>
        );
    }
  };

  return (
    <Card className="border border-zinc-300 bg-white/90 shadow-sm">
      <CardHeader className="pb-3 border-b border-zinc-200 flex flex-row items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg text-zinc-900 font-semibold">{result.methodName}</CardTitle>
            {result.isLeastSquares && (
              <Badge variant="secondary" className="bg-zinc-50 text-zinc-900 font-medium border border-cyan-700">
                Least-Squares Mode (Overdetermined)
              </Badge>
            )}
          </div>
          <p className="text-xs text-zinc-500 mt-1">{result.statusMessage}</p>
        </div>
        <div>{getStatusBadge()}</div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Core Numerical Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Runtime</span>
              <Clock className="h-3.5 w-3.5 text-zinc-900 font-medium" />
            </div>
            <div className="text-base font-mono font-bold text-zinc-800 mt-1">
              {result.runtimeMs.toFixed(3)} <span className="text-xs font-normal text-zinc-500">ms</span>
            </div>
          </div>

          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>FLOPs</span>
              <Cpu className="h-3.5 w-3.5 text-blue-400" />
            </div>
            <div className="text-base font-mono font-bold text-zinc-800 mt-1">
              {result.flops.toLocaleString()}
            </div>
          </div>

          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>||r||₂ Residual</span>
              <Activity className="h-3.5 w-3.5 text-emerald-700" />
            </div>
            <div className="text-base font-mono font-bold text-emerald-700 mt-1">
              {result.residualNorm < 1e-4 ? result.residualNorm.toExponential(3) : result.residualNorm.toFixed(4)}
            </div>
          </div>

          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>||r|| / ||b|| Rel.</span>
              <Activity className="h-3.5 w-3.5 text-teal-400" />
            </div>
            <div className="text-base font-mono font-bold text-teal-400 mt-1">
              {result.relativeResidual < 1e-4 ? result.relativeResidual.toExponential(3) : result.relativeResidual.toFixed(4)}
            </div>
          </div>

          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Backward Error η</span>
              <Activity className="h-3.5 w-3.5 text-purple-400" />
            </div>
            <div className="text-base font-mono font-bold text-purple-400 mt-1">
              {result.backwardError < 1e-4 ? result.backwardError.toExponential(3) : result.backwardError.toFixed(4)}
            </div>
          </div>

          <div className="bg-zinc-50/60 p-2.5 rounded-md border border-zinc-200">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Stability Tier</span>
              <Info className="h-3.5 w-3.5 text-amber-700" />
            </div>
            <div className="text-xs font-semibold text-zinc-800 mt-1.5 truncate">
              {result.backwardError < 1e-12 ? 'Machine Precision' : result.backwardError < 1e-6 ? 'Stable' : 'Sensitive'}
            </div>
          </div>
        </div>

        {/* Solution Vector Display */}
        {result.solution ? (
          <div className="bg-zinc-50/80 rounded-md border border-zinc-200 p-3">
            <div className="text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2 flex items-center justify-between">
              <span>Computed Solution Vector x* ∈ ℝ^{result.solution.length}</span>
              <span className="text-[11px] font-mono text-zinc-500 font-normal">A · x* ≈ b</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
              {result.solution.map((val, idx) => {
                const varName = xVariables && xVariables[idx] ? xVariables[idx] : `x_${idx + 1}`;
                const resVal = result.residual[idx] !== undefined ? result.residual[idx] : 0;
                return (
                  <div key={idx} className="bg-white/90 border border-zinc-200 rounded p-2 flex flex-col justify-between">
                    <span className="text-xs text-zinc-900 font-medium font-mono truncate" title={varName}>
                      {varName}
                    </span>
                    <span className="text-sm font-mono font-bold text-zinc-900 mt-0.5">
                      {Math.abs(val) < 1e-4 && val !== 0 ? val.toExponential(4) : val.toFixed(4)}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500 mt-0.5">
                      r_{idx + 1}: {Math.abs(resVal) < 1e-4 ? resVal.toExponential(2) : resVal.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="bg-red-950/20 border border-red-900/40 rounded-md p-3 text-sm text-red-300">
            <strong>No solution vector produced.</strong> The matrix cannot be solved directly due to singularity or dimension incompatibility.
          </div>
        )}

        {/* Warnings Section */}
        {result.warnings.length > 0 && (
          <div className="bg-amber-50/20 border border-amber-800/40 rounded-md p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <AlertTriangle className="h-3.5 w-3.5" /> Numerical Warnings & Discrepancies
            </div>
            <ul className="list-disc list-inside text-xs text-amber-300/90 space-y-0.5 font-mono">
              {result.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Diagnostics Toggle */}
        <div>
          <button
            onClick={() => setShowDiagnostics(!showDiagnostics)}
            className="flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-900 font-medium transition-colors py-1"
          >
            {showDiagnostics ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {showDiagnostics ? 'Hide Solver Execution Diagnostics' : 'Show Solver Execution Diagnostics'}
          </button>

          {showDiagnostics && (
            <div className="mt-2 bg-zinc-50 border border-zinc-200 rounded p-3 text-xs font-mono text-zinc-600 space-y-1">
              {result.diagnostics.map((diag, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-zinc-900 font-medium">›</span>
                  <span>{diag}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
