import React, { useMemo, useState } from 'react';
import { useNumericalSystem } from '../store/NumericalSystemContext';
import { solveGaussianElimination, solveLU, solveHouseholderQR } from '../engine/numerical/directSolvers';
import { solveGaussSeidel, solveJacobi, solveSOR, solveCG, solveGMRES, solvePreconditionedGMRES } from '../engine/numerical/iterativeSolvers';
import { analyzeMatrix } from '../engine/numerical/matrixAnalysis';
import { Tooltip } from '../components/ui/Tooltip';

export default function SolverComparison() {
  const { system } = useNumericalSystem();
  
  const [maxIter, setMaxIter] = useState(100);
  const [tol, setTol] = useState(1e-10);

  const results = useMemo(() => {
    const analysis = analyzeMatrix(system.A);
    const m = system.A.length;
    const n = system.A[0].length;
    
    // Direct Solvers
    const t0 = performance.now();
    const gaussResult = solveGaussianElimination(system.A, system.b);
    const gaussTime = performance.now() - t0;
    
    const t1 = performance.now();
    let luResult = null;
    let luTime = 0;
    if (m === n) {
      luResult = solveLU(system.A, system.b);
    }
    luTime = performance.now() - t1;

    const t2 = performance.now();
    const qrResult = solveHouseholderQR(system.A, system.b);
    const qrTime = performance.now() - t2;

    const xRef = gaussResult.solution || new Array(n).fill(0);

    const iterativeSolvers = [];
    if (m === n) {
      iterativeSolvers.push(solveJacobi(system.A, system.b, maxIter, tol, xRef));
      iterativeSolvers.push(solveGaussSeidel(system.A, system.b, maxIter, tol, xRef));
      iterativeSolvers.push(solveSOR(system.A, system.b, 1.5, maxIter, tol, xRef));
      
      if (analysis.isSymmetric) {
        iterativeSolvers.push(solveCG(system.A, system.b, maxIter, tol, xRef));
      } else {
        iterativeSolvers.push({ method: 'Conjugate Gradient', converged: false, message: 'Matrix is not symmetric', iterations: [], runtimeMs: 0, x: [] });
      }
      
      iterativeSolvers.push(solveGMRES(system.A, system.b, maxIter, tol, xRef));
      iterativeSolvers.push(solvePreconditionedGMRES(system.A, system.b, maxIter, tol, xRef));
    }

    return {
      m, n,
      gauss: { ...gaussResult, runtimeMs: gaussTime },
      lu: luResult ? { ...luResult, runtimeMs: luTime } : null,
      qr: { ...qrResult, runtimeMs: qrTime },
      iterative: iterativeSolvers
    };
  }, [system, maxIter, tol]);

  return (
    <div className="h-full flex flex-col">
      <div className="mb-6 flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Solver Benchmark Comparison</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Compare performance, accuracy, and convergence across direct and iterative methods.
          </p>
        </div>
        
        {results.m === results.n && (
          <div className="flex gap-4 items-center bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 p-2 rounded-lg">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase text-zinc-500 font-bold px-1">Max Iters</label>
              <input type="number" value={maxIter} onChange={e => setMaxIter(Number(e.target.value))} className="bg-zinc-50 border border-zinc-300 rounded px-2 py-1 text-sm w-20 text-zinc-800 outline-none focus:border-zinc-900" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase text-zinc-500 font-bold px-1">Tolerance</label>
              <input type="number" value={tol} onChange={e => setTol(Number(e.target.value))} className="bg-zinc-50 border border-zinc-300 rounded px-2 py-1 text-sm w-24 text-zinc-800 outline-none focus:border-zinc-900" />
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-zinc-500 uppercase bg-zinc-50/50 border-b border-zinc-200">
            <tr>
              <th className="px-4 py-3">Method</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Residual</th>
              <th className="px-4 py-3">Relative Residual</th>
              <th className="px-4 py-3">Forward Error</th>
              <th className="px-4 py-3">Iterations</th>
              <th className="px-4 py-3">Runtime (ms)</th>
              <th className="px-4 py-3">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {/* Direct Methods */}
            <tr className="hover:bg-zinc-100/30">
              <td className="px-4 py-3 font-medium text-zinc-800">Gaussian Elimination</td>
              <td className="px-4 py-3"><StatusBadge status={results.gauss.status === 'success'} /></td>
              <td className="px-4 py-3 font-mono text-xs">{results.gauss.residualNorm?.toExponential(4)}</td>
              <td className="px-4 py-3 font-mono text-xs">{results.gauss.relativeResidual?.toExponential(4)}</td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500">— (Reference)</td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
              <td className="px-4 py-3 font-mono text-xs">{results.gauss.runtimeMs.toFixed(2)}</td>
              <td className="px-4 py-3 text-xs text-zinc-500 truncate max-w-[200px]" title={results.gauss.statusMessage}>{results.gauss.statusMessage}</td>
            </tr>
            
            <tr className="hover:bg-zinc-100/30">
              <td className="px-4 py-3 font-medium text-zinc-800">LU Decomposition</td>
              {results.lu ? (
                <>
                  <td className="px-4 py-3"><StatusBadge status={results.lu.status === 'success'} /></td>
                  <td className="px-4 py-3 font-mono text-xs">{results.lu.residualNorm?.toExponential(4)}</td>
                  <td className="px-4 py-3 font-mono text-xs">{results.lu.relativeResidual?.toExponential(4)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
                  <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
                  <td className="px-4 py-3 font-mono text-xs">{results.lu.runtimeMs.toFixed(2)}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500 truncate max-w-[200px]" title={results.lu.statusMessage}>{results.lu.statusMessage}</td>
                </>
              ) : (
                <td colSpan={7} className="px-4 py-3 text-zinc-500 italic">Not applicable (Requires square matrix)</td>
              )}
            </tr>

            <tr className="hover:bg-zinc-100/30">
              <td className="px-4 py-3 font-medium text-zinc-800">Householder QR</td>
              <td className="px-4 py-3"><StatusBadge status={results.qr.status === 'success'} /></td>
              <td className="px-4 py-3 font-mono text-xs">{results.qr.residualNorm?.toExponential(4)}</td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
              <td className="px-4 py-3 font-mono text-xs text-zinc-500">—</td>
              <td className="px-4 py-3 font-mono text-xs">{results.qr.runtimeMs.toFixed(2)}</td>
              <td className="px-4 py-3 text-xs text-zinc-500 truncate max-w-[200px]" title={results.qr.statusMessage}>
                {results.m > results.n ? "Least Squares Solution" : results.qr.statusMessage}
              </td>
            </tr>

            {/* Iterative Methods */}
            {results.m === results.n ? results.iterative.map((res, i) => {
              const it = res.iterations[res.iterations.length - 1];
              const valid = it !== undefined;
              return (
                <tr key={i} className="hover:bg-zinc-100/30">
                  <td className="px-4 py-3 font-medium text-zinc-800">{res.method}</td>
                  <td className="px-4 py-3"><StatusBadge status={res.converged} failedText="Did not converge" /></td>
                  <td className="px-4 py-3 font-mono text-xs">{valid ? it.residual.toExponential(4) : '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{valid ? it.relativeResidual.toExponential(4) : '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{valid && it.forwardError ? it.forwardError.toExponential(4) : '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{valid ? it.iteration : '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs">{res.runtimeMs.toFixed(2)}</td>
                  <td className="px-4 py-3 text-xs text-zinc-500 truncate max-w-[200px]" title={res.message}>{res.message}</td>
                </tr>
              );
            }) : (
              <tr>
                <td colSpan={8} className="px-4 py-6 text-center text-zinc-500 italic">
                  Iterative solvers require square matrices. The current system is {results.m}x{results.n}.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatusBadge({ status, failedText = "Failed" }: { status: boolean, failedText?: string }) {
  if (status) return <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50/50 text-emerald-700 border border-emerald-200/50">Success</span>;
  return <span className="px-2 py-0.5 rounded text-xs font-medium bg-amber-50/50 text-amber-700 border border-amber-200/50">{failedText}</span>;
}

