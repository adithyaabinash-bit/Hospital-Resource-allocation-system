import React from 'react';
import { DirectSolverResult } from '../../types/solvers';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { CheckCircle2, AlertTriangle, XCircle, Award } from 'lucide-react';

interface SolverComparisonTableProps {
  results: {
    gaussian: DirectSolverResult;
    lu: DirectSolverResult;
    qr: DirectSolverResult;
  };
  xVariables?: string[];
  onSelectMethod?: (method: 'gaussian_elimination' | 'lu_decomposition' | 'qr_householder') => void;
}

export function SolverComparisonTable({
  results,
  xVariables,
  onSelectMethod
}: SolverComparisonTableProps) {
  const solverList = [
    { key: 'gaussian' as const, res: results.gaussian, methodId: 'gaussian_elimination' as const, title: 'Gaussian Elimination' },
    { key: 'lu' as const, res: results.lu, methodId: 'lu_decomposition' as const, title: 'LU Decomposition (PA = LU)' },
    { key: 'qr' as const, res: results.qr, methodId: 'qr_householder' as const, title: 'Householder QR Factorization' }
  ];

  // Find lowest backward error and fastest runtime among successful solves
  const successfulSolves = solverList.filter(s => s.res.status === 'success' || s.res.status === 'near_singular');
  const fastest = successfulSolves.length > 0
    ? successfulSolves.reduce((min, s) => s.res.runtimeMs < min.res.runtimeMs ? s : min, successfulSolves[0])
    : null;
  const mostAccurate = successfulSolves.length > 0
    ? successfulSolves.reduce((min, s) => s.res.backwardError < min.res.backwardError ? s : min, successfulSolves[0])
    : null;

  return (
    <Card className="border border-zinc-300 bg-white shadow-sm">
      <CardHeader className="pb-3 border-b border-zinc-200 flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base text-zinc-900 flex items-center gap-2">
            <span>Direct Numerical Solver Comprehensive Comparison</span>
          </CardTitle>
          <p className="text-xs text-zinc-500 mt-0.5">
            Side-by-side benchmark comparing runtime, floating point operations (FLOPs), residual norms, and backward stability.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {fastest && (
            <Badge variant="secondary" className="bg-zinc-50 text-zinc-900 font-medium border border-zinc-300 text-[11px] flex items-center gap-1">
              <Award className="h-3 w-3" /> Fastest: {fastest.title.split(' ')[0]} ({fastest.res.runtimeMs.toFixed(3)}ms)
            </Badge>
          )}
          {mostAccurate && (
            <Badge variant="secondary" className="bg-purple-950 text-purple-400 border border-purple-800 text-[11px] flex items-center gap-1">
              <Award className="h-3 w-3" /> Highest Precision: {mostAccurate.title.split(' ')[0]}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-4 overflow-x-auto">
        <table className="w-full text-xs font-mono border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50/80 text-zinc-500 text-left">
              <th className="p-3 text-zinc-600 font-semibold font-sans">Numerical Method</th>
              <th className="p-3 font-sans">Status</th>
              <th className="p-3 text-right">Runtime (ms)</th>
              <th className="p-3 text-right">Complexity (FLOPs)</th>
              <th className="p-3 text-right">||r||₂ Residual</th>
              <th className="p-3 text-right">Relative Residual</th>
              <th className="p-3 text-right">Backward Error η</th>
              <th className="p-3 text-center font-sans">Factorization Cached?</th>
              <th className="p-3 text-center font-sans">Action</th>
            </tr>
          </thead>
          <tbody>
            {solverList.map(({ key, res, methodId, title }) => {
              const isFastest = fastest?.key === key;
              const isAccurate = mostAccurate?.key === key;

              return (
                <tr
                  key={key}
                  className="border-b border-zinc-200/80 hover:bg-zinc-100/40 transition-colors"
                >
                  <td className="p-3 font-sans font-medium text-zinc-800">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{title}</span>
                      {res.isLeastSquares && (
                        <Badge variant="secondary" className="text-[10px] px-1 py-0 bg-zinc-50 text-zinc-900 font-medium">
                          Least Squares
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    {res.status === 'success' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-sans">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Solved
                      </span>
                    ) : res.status === 'near_singular' ? (
                      <span className="inline-flex items-center gap-1 text-amber-700 font-sans">
                        <AlertTriangle className="h-3.5 w-3.5" /> Near-Singular
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-400 font-sans">
                        <XCircle className="h-3.5 w-3.5" /> {res.status}
                      </span>
                    )}
                  </td>
                  <td className={`p-3 text-right ${isFastest ? 'text-zinc-700 font-bold' : 'text-zinc-600'}`}>
                    {res.runtimeMs.toFixed(3)}
                  </td>
                  <td className="p-3 text-right text-blue-300 font-mono">
                    {res.flops.toLocaleString()}
                  </td>
                  <td className="p-3 text-right text-emerald-700 font-mono">
                    {res.residualNorm < 1e-4 ? res.residualNorm.toExponential(3) : res.residualNorm.toFixed(4)}
                  </td>
                  <td className="p-3 text-right text-teal-400 font-mono">
                    {res.relativeResidual < 1e-4 ? res.relativeResidual.toExponential(3) : res.relativeResidual.toFixed(4)}
                  </td>
                  <td className={`p-3 text-right font-mono ${isAccurate ? 'text-purple-300 font-bold' : 'text-purple-400'}`}>
                    {res.backwardError < 1e-4 ? res.backwardError.toExponential(3) : res.backwardError.toFixed(4)}
                  </td>
                  <td className="p-3 text-center text-zinc-500 font-sans">
                    {key === 'lu' ? (
                      <span className="text-emerald-700 font-semibold text-[11px]">Yes (P, L, U)</span>
                    ) : key === 'qr' ? (
                      <span className="text-zinc-900 font-medium font-semibold text-[11px]">Yes (Q, R)</span>
                    ) : (
                      <span className="text-zinc-600 text-[11px]">No (Direct In-place)</span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {onSelectMethod && (
                      <button
                        onClick={() => onSelectMethod(methodId)}
                        className="text-xs text-zinc-900 font-medium hover:text-zinc-700 hover:underline font-sans"
                      >
                        Inspect Details →
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
