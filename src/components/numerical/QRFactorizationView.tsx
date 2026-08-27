import React from 'react';
import { DirectSolverResult, QRSolutionData } from '../../types/solvers';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ShieldCheck, Target, AlertCircle, Info, Sparkles } from 'lucide-react';

interface QRFactorizationViewProps {
  result: DirectSolverResult;
  initialA: number[][];
  initialB: number[];
  xVariables?: string[];
  rowNames?: string[];
}

export function QRFactorizationView({
  result,
  initialA,
  initialB,
  xVariables,
  rowNames
}: QRFactorizationViewProps) {
  const qrData: QRSolutionData | undefined = result.qrData;
  const m = initialA.length;
  const n = initialA[0]?.length || 0;
  const isOverdetermined = m > n;

  if (!qrData) {
    return (
      <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-6 text-center text-zinc-500">
        No QR factorization data available for this linear system.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overdetermined / Least Squares Specialized Banner */}
      {isOverdetermined && (
        <div className="bg-zinc-50/40 border border-cyan-700/60 rounded-lg p-4 space-y-2 text-cyan-200">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-700">
            <Target className="h-4 w-4 text-zinc-900 font-medium" />
            <span>Overdetermined System ({m} Equations &gt; {n} Variables) — Least Squares Problem Solved</span>
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Since there are more equations than variables, an exact solution A·x = b may not exist. Householder QR computes the unique least-squares solution that minimizes the Euclidean 2-norm of the residual vector min ||b - Ax||₂.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono">
            <span className="bg-white/90 border border-zinc-300/80 px-2.5 py-1 rounded text-zinc-700">
              Optimal 2-Norm Residual: ||c₂||₂ = {qrData.leastSquaresResidualNorm !== undefined ? qrData.leastSquaresResidualNorm.toFixed(4) : result.residualNorm.toFixed(4)}
            </span>
            <span className="bg-white/90 border border-zinc-200 px-2.5 py-1 rounded text-zinc-500">
              Solvable Projected Part: ||c₁||₂ = {qrData.cVector ? Math.sqrt(qrData.cVector.slice(0, n).reduce((s, v) => s + v * v, 0)).toFixed(4) : '-'}
            </span>
          </div>
        </div>
      )}

      {/* Householder Decomposition Matrices Card */}
      <Card className="border border-zinc-300 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-zinc-200 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-zinc-900 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-zinc-900 font-medium" />
              <span>Householder QR Factorization: A = Q · R</span>
            </CardTitle>
            <p className="text-xs text-zinc-500 mt-0.5">
              Orthogonal matrix Q (QᵀQ = I) and Upper Triangular matrix R.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="text-xs">
              <ShieldCheck className="h-3 w-3 mr-1" />
              ||QᵀQ - I||_∞ = {qrData.orthogonalityError.toExponential(2)}
            </Badge>
            <Badge variant="secondary" className="text-xs font-mono">
              Dimension: {m}×{m} (Q), {m}×{n} (R)
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Orthogonal Matrix Q */}
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                <span>Orthogonal Matrix Q ({m}×{m})</span>
                <span className="text-[11px] text-zinc-500 font-mono">Qᵀ = Q⁻¹</span>
              </div>
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <tbody>
                    {qrData.Q.map((row, i) => (
                      <tr key={i} className="border-b border-zinc-200">
                        {row.map((val, j) => (
                          <td
                            key={j}
                            className={`p-1.5 text-right ${
                              j < n ? 'text-zinc-800 bg-zinc-50/10' : 'text-zinc-500'
                            }`}
                          >
                            {Math.abs(val) < 1e-12 ? '0.000' : val.toFixed(3)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono">
                First {n} columns span Col(A); remaining {m - n} columns span Col(A)⊥.
              </p>
            </div>

            {/* Upper Triangular Matrix R */}
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                <span>Upper Triangular Matrix R ({m}×{n})</span>
                <span className="text-[11px] text-zinc-500 font-mono">R = Qᵀ · A</span>
              </div>
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <tbody>
                    {qrData.R.map((row, i) => (
                      <tr key={i} className="border-b border-zinc-200">
                        {row.map((val, j) => (
                          <td
                            key={j}
                            className={`p-1.5 text-right ${
                              i === j
                                ? 'text-amber-300 font-bold bg-amber-50/20'
                                : j > i
                                ? 'text-zinc-800'
                                : 'text-zinc-700'
                            }`}
                          >
                            {Math.abs(val) < 1e-12 ? '0.000' : val.toFixed(3)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-zinc-500 font-mono">
                Back substitution performed on upper square partition R₁ ({n}×{n}).
              </p>
            </div>
          </div>

          {/* Transformed Vector c = Q^T * b Inspector */}
          {qrData.cVector && (
            <div className="bg-zinc-50/90 border border-zinc-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider">
                <span>Transformed Right-Hand Side Vector: c = Qᵀ · b ∈ ℝ^{m}</span>
                <span className="text-[11px] text-zinc-900 font-medium font-mono font-normal">
                  Solves R₁ x = c₁ with residual ||c₂||₂
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 pt-1">
                {qrData.cVector.map((val, i) => {
                  const isSolvablePart = i < n;
                  return (
                    <div
                      key={i}
                      className={`p-2 rounded border text-xs font-mono flex flex-col ${
                        isSolvablePart
                          ? 'bg-white border-zinc-300 text-zinc-900'
                          : 'bg-amber-50/20 border-amber-200/50 text-amber-300'
                      }`}
                    >
                      <span className="text-[10px] text-zinc-500">
                        {isSolvablePart ? `c₁[${i + 1}] (RHS)` : `c₂[${i - n + 1}] (Residual)`}
                      </span>
                      <span className="font-bold mt-0.5">{val.toFixed(4)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
