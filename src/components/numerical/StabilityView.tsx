import React, { useState, useMemo } from 'react';
import { LinearSystem } from '../../types/numerical';
import { analyzeMatrix } from '../../engine/numerical/matrixAnalysis';
import { solveGaussianElimination } from '../../engine/numerical/directSolvers';
import { computeEuclideanNorm, vectorSubtract, matrixVectorMultiply } from '../../engine/numerical/utils';
import { Tooltip } from '../ui/Tooltip';
import { AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { MathFormula } from '../ui/MathFormula';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface StabilityViewProps {
  system: LinearSystem;
}

export function StabilityView({ system }: StabilityViewProps) {
  const analysis = useMemo(() => analyzeMatrix(system.A), [system.A]);
  const solution = useMemo(() => solveGaussianElimination(system.A, system.b), [system.A, system.b]);
  
  // Numerical reference solution (acting as "exact" since we don't have infinite precision)
  // For actual perturbation analysis, we solve A(x_hat) = b + delta_b
  const x_ref = solution.solution || new Array(system.A.length).fill(0); 

  const [perturbationMagnitude, setPerturbationMagnitude] = useState<number>(0.01);
  
  const perturbedSystem = useMemo(() => {
    // Perturb b slightly
    const b_pert = system.b.map((val, i) => val + (i % 2 === 0 ? perturbationMagnitude : -perturbationMagnitude));
    const sol_pert = solveGaussianElimination(system.A, b_pert);
    const x_pert = sol_pert.solution || new Array(system.A.length).fill(0);
    
    // Compute norms
    const normXRef = computeEuclideanNorm(x_ref);
    const errVec = vectorSubtract(x_pert, x_ref);
    const forwardError = normXRef > 0 ? computeEuclideanNorm(errVec) / normXRef : 0;
    
    // Residual for perturbed solution in ORIGINAL system (how well it solves original)
    // Wait, the standard perturbation bounds: ||delta x|| / ||x|| <= kappa(A) * ||delta b|| / ||b||
    // Let's compute residual of perturbed system:
    const r = vectorSubtract(b_pert, matrixVectorMultiply(system.A, x_pert));
    
    // Norm of A (Frobenius)
    let normA = 0;
    for (let i = 0; i < system.A.length; i++) {
      for (let j = 0; j < system.A[0].length; j++) {
        normA += system.A[i][j] * system.A[i][j];
      }
    }
    normA = Math.sqrt(normA);
    const normX = computeEuclideanNorm(x_pert);
    const normB = computeEuclideanNorm(b_pert);
    const relativeResidual = computeEuclideanNorm(r) / (normA * normX + normB || 1e-15);

    return {
      b_pert,
      x_pert,
      forwardError,
      residualNorm: computeEuclideanNorm(r),
      relativeResidual,
    };
  }, [system, x_ref, perturbationMagnitude]);

  const kappa = analysis.conditionNumberEst ?? Infinity;
  const isIllConditioned = kappa > 1e4;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Core Stability Metrics */}
        <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-zinc-900 flex items-center gap-2">
              Numerical Stability
              <Tooltip content={
                <div>
                  <p><strong>Condition Number κ(A)</strong> measures how much output value changes for a small change in the input.</p>
                  <p className="mt-1 border-t border-zinc-300 pt-1">κ(A) = ||A|| · ||A⁻¹||</p>
                </div>
              } />
            </h3>
            {isIllConditioned ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-400/10 px-2.5 py-1 rounded-full border border-amber-400/20">
                <AlertTriangle className="w-3.5 h-3.5" />
                Ill-Conditioned
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-400/10 px-2.5 py-1 rounded-full border border-emerald-400/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Well-Conditioned
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
              <span className="text-zinc-500 flex items-center gap-1.5">
                Condition Number κ(A)
              </span>
              <span className="text-xl font-mono text-zinc-900 font-medium">
                {kappa === Infinity ? '∞' : kappa.toExponential(4)}
              </span>
            </div>
            
            <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2">
              <span className="text-zinc-500 flex items-center gap-1.5">
                Baseline Residual ||b - Ax||₂
                <Tooltip content={
                  <div>
                    <p>The standard Euclidean norm of the residual vector. Often small even for unstable systems.</p>
                  </div>
                } />
              </span>
              <span className="text-lg font-mono text-zinc-800">
                {solution.residualNorm?.toExponential(4) || 0}
              </span>
            </div>

            <div className="flex items-baseline justify-between pb-2">
              <span className="text-zinc-500 flex items-center gap-1.5">
                Baseline Relative Residual
                <Tooltip content={
                  <div>
                    <p>Rigorous Normwise Backward Error.</p>
                    <MathFormula formula="\eta = \frac{\|r\|_2}{\|A\|_F \|x\|_2 + \|b\|_2}" block={false} />
                  </div>
                } />
              </span>
              <span className="text-lg font-mono text-zinc-800">
                {solution.relativeResidual?.toExponential(4) || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Informative Panel */}
        <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5">
           <h3 className="text-lg font-medium text-zinc-900 flex items-center gap-2 mb-3">
             Stability Heuristics
           </h3>
           <p className="text-sm text-zinc-600 leading-relaxed mb-4">
             A small residual (<MathFormula formula="\|r\| \approx 0" />) does <strong>not</strong> guarantee a small forward error (<MathFormula formula="\|x - x_{\text{exact}}\|" />). 
             <br /><br />
             The relationship is bounded by the condition number:
             <div className="bg-zinc-50 p-3 mt-2 rounded border border-zinc-200 flex justify-center">
               <MathFormula formula="\frac{\|\Delta x\|}{\|x\|} \le \kappa(A) \frac{\|\Delta b\|}{\|b\|}" />
             </div>
           </p>
           {isIllConditioned && (
             <div className="p-3 bg-amber-50/30 border border-amber-200/50 rounded flex gap-3 text-sm text-amber-200/90">
               <AlertTriangle className="w-5 h-5 shrink-0 text-amber-500" />
               <p>
                 Because κ(A) is large ({kappa.toExponential(1)}), small inaccuracies in data (like measuring hospital capacity) can cause massive shifts in optimal variable allocation.
               </p>
             </div>
           )}
        </div>
      </div>

      {/* Perturbation Sensitivity Simulator */}
      <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
          <h3 className="text-lg font-medium text-zinc-900 flex items-center gap-2">
            Perturbation Sensitivity Simulator
            <Tooltip content={
              <div>
                <p>Simulates adding small random noise Δb to the right-hand side, representing real-world measurement uncertainty.</p>
              </div>
            } />
          </h3>
          <div className="flex items-center gap-3 bg-zinc-50 p-1.5 rounded-lg border border-zinc-200">
            <span className="text-xs text-zinc-500 pl-2">Magnitude ||Δb||:</span>
            <select 
              value={perturbationMagnitude}
              onChange={(e) => setPerturbationMagnitude(Number(e.target.value))}
              className="bg-zinc-100 border-none text-zinc-800 text-xs rounded px-2 py-1 outline-none focus:ring-1 focus:ring-cyan-500"
            >
              <option value={1e-8}>1e-8 (Negligible)</option>
              <option value={1e-4}>1e-4 (Small)</option>
              <option value={0.01}>1e-2 (Moderate)</option>
              <option value={0.5}>0.5 (Large)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500 font-medium">Forward Error</span>
            <span className={twMerge(
              "text-2xl font-mono",
              perturbedSystem.forwardError > 0.1 ? "text-amber-700" : "text-emerald-700"
            )}>
              {perturbedSystem.forwardError.toExponential(4)}
            </span>
            <span className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
              <MathFormula formula="\frac{\|x_{\text{pert}} - x_{\text{ref}}\|_2}{\|x_{\text{ref}}\|_2}" />
              <Tooltip content="Relative Forward Error: Measures how far the computed solution is from the true/reference solution." />
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500 font-medium">Backward Error</span>
            <span className="text-2xl font-mono text-zinc-900 font-medium">
              {perturbedSystem.relativeResidual.toExponential(4)}
            </span>
            <span className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
              <MathFormula formula="\eta = \frac{\|r\|_2}{\|A\|_F\|x\|_2 + \|b\|_2}" />
              <Tooltip content="Rigorous Normwise Backward Error (Relative Residual). Evaluates if the exact solution solves a nearby problem." />
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-zinc-500 font-medium">Perturbed Residual</span>
            <span className="text-2xl font-mono text-zinc-800">
              {perturbedSystem.residualNorm.toExponential(4)}
            </span>
            <span className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
              <MathFormula formula="\|b_{\text{pert}} - A x_{\text{pert}}\|_2" />
              <Tooltip content="Absolute Euclidean norm of the residual vector." />
            </span>
          </div>
        </div>
        
        {/* Visual explanation of small residual + high cond */}
        {perturbedSystem.forwardError > 0.05 && perturbedSystem.relativeResidual < 1e-5 && (
          <div className="mt-6 p-4 bg-zinc-100/50 border border-zinc-300/50 rounded-lg">
            <h4 className="text-sm font-medium text-amber-300 flex items-center gap-2 mb-2">
              <Info className="w-4 h-4" />
              The Illusion of Accuracy
            </h4>
            <p className="text-sm text-zinc-600">
              Notice that the <strong>Relative Residual (Backward Error)</strong> is incredibly small ({perturbedSystem.relativeResidual.toExponential(2)}), 
              implying the system equation <MathFormula formula="Ax = b" /> is satisfied almost perfectly. 
              However, the <strong>Forward Error</strong> is significantly large ({perturbedSystem.forwardError.toExponential(2)}). 
              This is the hallmark of an ill-conditioned system: a small residual does not guarantee a correct solution!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
