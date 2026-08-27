import React, { useState } from 'react';
import { DirectSolverResult, LUSolutionData } from '../../types/solvers';
import { solveLUWithRHS, vecNorm2, vecSub } from '../../engine/numerical/directSolvers';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Layers, Zap, CheckCircle2, ArrowRight, PlusCircle, RefreshCw } from 'lucide-react';

interface LUDecompositionViewProps {
  result: DirectSolverResult;
  initialA: number[][];
  initialB: number[];
  xVariables?: string[];
  rowNames?: string[];
}

export function LUDecompositionView({
  result,
  initialA,
  initialB,
  xVariables,
  rowNames
}: LUDecompositionViewProps) {
  const luData: LUSolutionData | undefined = result.luData;
  const n = initialA.length;

  // State for Repeated RHS Workbench
  const [repeatedRhsList, setRepeatedRhsList] = useState<Array<{ id: string; label: string; b: number[]; x: number[]; runtimeMs: number }>>([
    {
      id: 'base-rhs',
      label: 'Nominal System (Current b)',
      b: [...initialB],
      x: result.solution ? [...result.solution] : [],
      runtimeMs: result.runtimeMs
    }
  ]);

  const [customBInput, setCustomBInput] = useState<string>(
    initialB.map(v => v.toFixed(1)).join(', ')
  );
  const [customLabel, setCustomLabel] = useState<string>('Surge Shift Scenario');

  if (!luData) {
    return (
      <div className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 rounded-lg p-6 text-center text-zinc-500">
        No LU decomposition data available. Ensure the active system is square (m = n) and non-singular.
      </div>
    );
  }

  // Evaluate factorization accuracy ||PA - LU||_inf
  const evaluateLUAccuracy = () => {
    const { P, L, U } = luData;
    let maxErr = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        // Compute (PA)_ij
        let pa_ij = 0;
        for (let k = 0; k < n; k++) {
          pa_ij += P[i][k] * initialA[k][j];
        }
        // Compute (LU)_ij
        let lu_ij = 0;
        for (let k = 0; k < n; k++) {
          lu_ij += L[i][k] * U[k][j];
        }
        const err = Math.abs(pa_ij - lu_ij);
        if (err > maxErr) maxErr = err;
      }
    }
    return maxErr;
  };

  const luAccuracyErr = evaluateLUAccuracy();

  // Handler for evaluating a new RHS with cached LU
  const handleSolveCustomRHS = () => {
    try {
      const parsedValues = customBInput
        .split(/[,\s]+/)
        .map(s => s.trim())
        .filter(s => s.length > 0)
        .map(Number);

      if (parsedValues.length !== n || parsedValues.some(isNaN)) {
        alert(`Please enter exactly ${n} valid numeric values separated by commas.`);
        return;
      }

      const t0 = performance.now();
      const { x } = solveLUWithRHS(luData, parsedValues);
      const t1 = performance.now();

      const newEntry = {
        id: `rhs-${Date.now()}`,
        label: customLabel || `Scenario #${repeatedRhsList.length + 1}`,
        b: parsedValues,
        x,
        runtimeMs: t1 - t0
      };

      setRepeatedRhsList(prev => [...prev, newEntry]);
    } catch (e: any) {
      alert(`Error solving repeated RHS: ${e.message}`);
    }
  };

  const handleApplyPreset = (type: 'surge' | 'night' | 'reduction') => {
    let newB: number[];
    let label: string;
    if (type === 'surge') {
      newB = initialB.map(v => Math.round(v * 1.35 * 10) / 10);
      label = '+35% Surge Demand';
    } else if (type === 'night') {
      newB = initialB.map(v => Math.round(v * 0.65 * 10) / 10);
      label = 'Night Shift (-35%)';
    } else {
      newB = initialB.map((v, i) => Math.round((v + (i % 2 === 0 ? 20 : -10)) * 10) / 10);
      label = 'Shifted Department Load';
    }
    setCustomBInput(newB.join(', '));
    setCustomLabel(label);
  };

  return (
    <div className="space-y-6">
      {/* Factorization Overview Card */}
      <Card className="border border-zinc-300 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-zinc-200 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-zinc-900 flex items-center gap-2">
              <Layers className="h-4 w-4 text-zinc-900 font-medium" />
              <span>LU Factorization with Partial Pivoting: P · A = L · U</span>
            </CardTitle>
            <p className="text-xs text-zinc-500 mt-0.5">
              Decomposes system into permutation matrix P, unit lower triangular L, and upper triangular U.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="success" className="text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              ||PA - LU||_∞ = {luAccuracyErr < 1e-12 ? '0.00 (Exact)' : luAccuracyErr.toExponential(2)}
            </Badge>
            <Badge variant="secondary" className="text-xs font-mono">
              det(A) = {luData.detA.toFixed(2)}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-6">
          {/* Matrices Grid (P, L, U) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Permutation Matrix P */}
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                <span>Permutation Matrix P</span>
                <span className="text-[11px] text-zinc-500 font-mono">{luData.numSwaps} Swaps</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <tbody>
                    {luData.P.map((row, i) => (
                      <tr key={i} className="border-b border-zinc-200">
                        {row.map((val, j) => (
                          <td
                            key={j}
                            className={`p-1.5 text-center ${
                              val === 1 ? 'bg-zinc-50/60 text-zinc-700 font-bold' : 'text-zinc-600'
                            }`}
                          >
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-zinc-500 mt-2 font-mono">
                Pivots: [{luData.pivotIndices.map(p => p + 1).join(', ')}]
              </p>
            </div>

            {/* Lower Unit Triangular Matrix L */}
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                <span>Unit Lower Matrix L</span>
                <span className="text-[11px] text-zinc-500 font-mono">L_ii = 1.00</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <tbody>
                    {luData.L.map((row, i) => (
                      <tr key={i} className="border-b border-zinc-200">
                        {row.map((val, j) => (
                          <td
                            key={j}
                            className={`p-1.5 text-right ${
                              i === j
                                ? 'text-teal-400 font-bold'
                                : j < i
                                ? 'text-zinc-800 bg-white/40'
                                : 'text-zinc-700'
                            }`}
                          >
                            {val.toFixed(2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-zinc-500 mt-2 font-mono">
                Stores multipliers m_ik below diagonal.
              </p>
            </div>

            {/* Upper Triangular Matrix U */}
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3">
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-600 uppercase tracking-wider mb-2">
                <span>Upper Matrix U</span>
                <span className="text-[11px] text-zinc-500 font-mono">Rank {n}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border-collapse">
                  <tbody>
                    {luData.U.map((row, i) => (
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
                            {Math.abs(val) < 1e-12 ? '0.00' : val.toFixed(2)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-zinc-500 mt-2 font-mono">
                Diagonal contains final pivots.
              </p>
            </div>
          </div>

          {/* Two-Stage Solve Walkthrough */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-zinc-50/60 border border-zinc-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-teal-400 uppercase tracking-wide">
                <span>Stage 1: Forward Substitution (L · y = P · b)</span>
              </div>
              <p className="text-xs text-zinc-500">
                Solves intermediate vector <strong>y</strong> directly in O(n²) operations using unit lower triangular matrix L.
              </p>
              <div className="space-y-1 font-mono text-xs text-zinc-600 bg-white/80 p-2.5 rounded border border-zinc-200 max-h-36 overflow-y-auto">
                {luData.forwardSteps?.map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between py-0.5 border-b border-zinc-200/40">
                    <span className="text-teal-300">{s.eq}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-zinc-50/60 border border-zinc-200 rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wide">
                <span>Stage 2: Back Substitution (U · x = y)</span>
              </div>
              <p className="text-xs text-zinc-500">
                Solves final solution vector <strong>x</strong> in O(n²) operations using upper triangular matrix U.
              </p>
              <div className="space-y-1 font-mono text-xs text-zinc-600 bg-white/80 p-2.5 rounded border border-zinc-200 max-h-36 overflow-y-auto">
                {luData.backwardSteps?.map((s, idx) => (
                  <div key={idx} className="flex items-center justify-between py-0.5 border-b border-zinc-200/40">
                    <span className="text-amber-300">{s.eq}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Repeated RHS Laboratory Workbench */}
      <Card className="border border-zinc-300 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-zinc-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-700" />
              <CardTitle className="text-base text-zinc-900">
                Repeated Right-Hand-Side (RHS) Multi-Scenario Laboratory
              </CardTitle>
            </div>
            <Badge variant="secondary" className="bg-amber-50 text-amber-700 border border-amber-800 text-xs">
              Fast O(n²) Re-solve
            </Badge>
          </div>
          <p className="text-xs text-zinc-500 mt-1">
            Because matrix A is already factored into P, L, and U in O(n³) time, any new hospital demand/capacity vector <strong>b</strong> can be solved in milliseconds in O(n²) time.
          </p>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Preset Buttons and Input Form */}
          <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-600">Quick Scenario Presets:</span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleApplyPreset('surge')}
                  className="h-7 text-xs bg-white"
                >
                  +35% Surge Demand
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleApplyPreset('night')}
                  className="h-7 text-xs bg-white"
                >
                  Night Shift (-35%)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleApplyPreset('reduction')}
                  className="h-7 text-xs bg-white"
                >
                  Shifted Dept Load
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                  Scenario Label
                </label>
                <input
                  type="text"
                  value={customLabel}
                  onChange={e => setCustomLabel(e.target.value)}
                  className="w-full bg-white border border-zinc-300 rounded px-2.5 py-1.5 text-xs text-zinc-900 font-medium focus:outline-none focus:border-zinc-900"
                  placeholder="e.g. Surge Shift Scenario"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-zinc-500 uppercase tracking-wider mb-1">
                  New Vector b (comma-separated values for {n} rows)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customBInput}
                    onChange={e => setCustomBInput(e.target.value)}
                    className="flex-1 bg-white border border-zinc-300 rounded px-2.5 py-1.5 text-xs font-mono text-zinc-700 focus:outline-none focus:border-zinc-900"
                    placeholder={`e.g. ${initialB.join(', ')}`}
                  />
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleSolveCustomRHS}
                    className="h-8 bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm text-white text-xs gap-1"
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Solve in O(n²)
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Solved RHS Scenarios Table */}
          <div className="overflow-x-auto border border-zinc-200 rounded-lg bg-zinc-50">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-zinc-200 bg-white/70 text-zinc-500 text-left">
                  <th className="p-2.5 text-zinc-600 font-semibold font-sans">Scenario</th>
                  <th className="p-2.5 text-amber-700 font-semibold">Input RHS Vector b</th>
                  <th className="p-2.5 text-zinc-700 font-semibold">Solved Allocation Vector x*</th>
                  <th className="p-2.5 text-right text-zinc-500 font-sans">Solve Time</th>
                </tr>
              </thead>
              <tbody>
                {repeatedRhsList.map((entry, idx) => (
                  <tr key={entry.id} className="border-b border-zinc-200 hover:bg-white/40">
                    <td className="p-2.5 font-sans font-medium text-zinc-800">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                        <span>{entry.label}</span>
                      </div>
                    </td>
                    <td className="p-2.5 text-amber-300">
                      [{entry.b.map(v => v.toFixed(1)).join(', ')}]
                    </td>
                    <td className="p-2.5 text-zinc-700 font-bold">
                      [{entry.x.map(v => v.toFixed(2)).join(', ')}]
                    </td>
                    <td className="p-2.5 text-right font-mono text-zinc-500">
                      {entry.runtimeMs.toFixed(3)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
