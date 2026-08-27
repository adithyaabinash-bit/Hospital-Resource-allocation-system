import React, { useState, useMemo } from 'react';
import { LinearSystem } from '../../types/numerical';
import { solveGaussSeidel } from '../../engine/numerical/iterativeSolvers';
import { solveGaussianElimination } from '../../engine/numerical/directSolvers';
import { Tooltip } from '../ui/Tooltip';
import { MathFormula } from '../ui/MathFormula';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend } from 'recharts';
import { analyzeMatrix } from '../../engine/numerical/matrixAnalysis';
import { AlertTriangle } from 'lucide-react';

interface ConvergenceViewProps {
  system: LinearSystem;
}

export function ConvergenceView({ system }: ConvergenceViewProps) {
  const [maxIterations, setMaxIterations] = useState<number>(50);
  const [tolerance, setTolerance] = useState<number>(1e-10);

  const reference = useMemo(() => solveGaussianElimination(system.A, system.b), [system.A, system.b]);
  const analysis = useMemo(() => analyzeMatrix(system.A), [system.A]);

  const result = useMemo(() => {
    const refX = reference.solution || new Array(system.A.length).fill(0);
    return solveGaussSeidel(system.A, system.b, maxIterations, tolerance, refX);
  }, [system.A, system.b, maxIterations, tolerance, reference.solution]);

  const chartData = useMemo(() => {
    return result.iterations.map((it) => ({
      iteration: it.iteration,
      residual: it.residual > 0 ? it.residual : 1e-16,
      relativeResidual: it.relativeResidual > 0 ? it.relativeResidual : 1e-16,
      forwardError: (it.forwardError !== undefined && it.forwardError > 0) ? it.forwardError : 1e-16,
    }));
  }, [result]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 p-4 rounded-lg">
        <div>
          <h3 className="text-lg font-medium text-zinc-900 flex items-center gap-2">
            Gauss-Seidel Convergence Analysis
            <Tooltip content="An iterative method that solves linear systems. Convergence is guaranteed if the matrix is strictly diagonally dominant or symmetric positive definite." />
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            {result.converged ? (
              <span className="text-emerald-700">Converged after {result.iterations.length - 1} iterations.</span>
            ) : (
              <span className="text-amber-700">Did not converge within max iterations.</span>
            )}
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Max Iterations</label>
            <input 
              type="number" 
              value={maxIterations}
              onChange={(e) => setMaxIterations(Number(e.target.value))}
              className="bg-zinc-50 border border-zinc-200 rounded px-2 py-1 text-sm text-zinc-800 w-24 outline-none focus:border-zinc-900"
              min={1}
              max={1000}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Tolerance</label>
            <select 
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="bg-zinc-50 border border-zinc-200 rounded px-2 py-1 text-sm text-zinc-800 w-24 outline-none focus:border-zinc-900"
            >
              <option value={1e-4}>1e-4</option>
              <option value={1e-6}>1e-6</option>
              <option value={1e-10}>1e-10</option>
              <option value={1e-14}>1e-14</option>
            </select>
          </div>
        </div>
      </div>

      {!analysis.isStrictlyDiagonallyDominant && !analysis.isPositiveDefiniteEstimate && (
        <div className="p-3 bg-amber-50/30 border border-amber-200/50 rounded flex gap-3 text-sm text-amber-200/90">
          <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
          <p>
            This matrix is neither strictly diagonally dominant nor SPD. Gauss-Seidel may diverge or oscillate rather than converging to the exact solution.
          </p>
        </div>
      )}

      {/* Logarithmic Plot */}
      <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5 h-[400px]">
        <h4 className="text-sm font-medium text-zinc-800 mb-4 flex items-center justify-between">
          Logarithmic Error Decay
          <span className="text-xs text-zinc-500">Log10 Scale on Y-Axis</span>
        </h4>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 30, left: 20, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis 
              dataKey="iteration" 
              stroke="#64748b" 
              fontSize={12} 
              tickMargin={10} 
              label={{ value: 'Iteration (k)', position: 'insideBottom', offset: -10, fill: '#64748b', fontSize: 12 }} 
            />
            <YAxis 
              scale="log" 
              domain={['auto', 'auto']} 
              stroke="#64748b" 
              fontSize={12}
              tickFormatter={(val) => val.toExponential(1)}
              label={{ value: 'Error / Residual', angle: -90, position: 'insideLeft', fill: '#64748b', fontSize: 12 }}
            />
            <RechartsTooltip 
              contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '0.5rem', fontSize: '12px' }}
              itemStyle={{ fontSize: '12px' }}
              labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
              formatter={(value: number) => value.toExponential(4)}
            />
            <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px', color: '#94a3b8' }} />
            
            <Line 
              type="monotone" 
              dataKey="residual" 
              name="Absolute Residual ||b - Ax||₂" 
              stroke="#06b6d4" // cyan-500
              strokeWidth={2}
              dot={chartData.length < 30}
              activeDot={{ r: 6 }} 
            />
            <Line 
              type="monotone" 
              dataKey="relativeResidual" 
              name="Relative Residual (Backward Error)" 
              stroke="#8b5cf6" // violet-500
              strokeWidth={2}
              dot={chartData.length < 30}
            />
            <Line 
              type="monotone" 
              dataKey="forwardError" 
              name="Forward Error ||x - x_ref||₂" 
              stroke="#ec4899" // pink-500
              strokeWidth={2}
              dot={chartData.length < 30}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Metrics breakdown */}
      {result.iterations.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(() => {
            const finalIt = result.iterations[result.iterations.length - 1];
            return (
              <>
                <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-4">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Final Iteration</div>
                  <div className="text-2xl font-mono text-zinc-800">{finalIt.iteration}</div>
                </div>
                <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-4">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Final Residual</div>
                  <div className="text-xl font-mono text-zinc-900 font-medium">{finalIt.residual.toExponential(4)}</div>
                </div>
                <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-4">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Convergence Rate</div>
                  <div className="text-xl font-mono text-violet-400">
                    {finalIt.convergenceRate > 0 ? finalIt.convergenceRate.toFixed(4) : '-'}
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">ρ = ||r_k|| / ||r_{'{k-1}'}||</div>
                </div>
                <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-4">
                  <div className="text-xs text-zinc-500 uppercase font-semibold mb-1">Stopping Criterion</div>
                  <div className="text-xl font-mono text-zinc-800">
                    ||r|| {'<'} ε
                  </div>
                  <div className="text-[10px] text-zinc-500 mt-1">ε = {tolerance.toExponential(0)}</div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
}
