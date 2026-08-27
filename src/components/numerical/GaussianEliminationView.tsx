import React, { useState } from 'react';
import { DirectSolverResult } from '../../types/solvers';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ChevronLeft, ChevronRight, Play, RotateCcw, ArrowUpDown, CornerDownRight } from 'lucide-react';

interface GaussianEliminationViewProps {
  result: DirectSolverResult;
  initialA: number[][];
  initialB: number[];
  xVariables?: string[];
  rowNames?: string[];
}

export function GaussianEliminationView({
  result,
  initialA,
  initialB,
  xVariables,
  rowNames
}: GaussianEliminationViewProps) {
  const steps = result.eliminationSteps || [];
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const totalSteps = steps.length;

  const currentStep = steps[currentStepIdx];
  const activeMatrix = currentStep ? currentStep.matrixState : initialA;
  const activeVector = currentStep ? currentStep.vectorState : initialB;

  const numRows = activeMatrix.length;
  const numCols = activeMatrix[0]?.length || 0;

  return (
    <div className="space-y-6">
      {/* Step Stepper Controller */}
      <Card className="border border-zinc-300 bg-white shadow-sm">
        <CardHeader className="pb-3 border-b border-zinc-200 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base text-zinc-900 flex items-center gap-2">
              <span>Step-by-Step Forward Elimination & Pivoting</span>
              <Badge variant="secondary" className="text-xs">
                {totalSteps > 0 ? `Step ${currentStepIdx + 1} of ${totalSteps}` : 'Initial Augmented Matrix'}
              </Badge>
            </CardTitle>
            <p className="text-xs text-zinc-500 mt-0.5">
              Tracks column-wise partial pivot selection, row permutations, and multiplier elimination.
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentStepIdx(0)}
              disabled={currentStepIdx === 0}
              className="h-8 px-2 text-xs"
              title="Reset to Step 1"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentStepIdx(prev => Math.max(0, prev - 1))}
              disabled={currentStepIdx === 0}
              className="h-8 px-2 text-xs gap-1"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentStepIdx(prev => Math.min(totalSteps - 1, prev + 1))}
              disabled={currentStepIdx >= totalSteps - 1}
              className="h-8 px-2 text-xs gap-1"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="pt-4 space-y-4">
          {/* Step Detail Callout */}
          {currentStep ? (
            <div className="bg-zinc-50/80 border border-zinc-200 rounded-lg p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm text-zinc-700 font-semibold">
                  <span className="bg-zinc-50 border border-zinc-300 text-zinc-900 font-medium px-2 py-0.5 rounded text-xs">
                    Stage {currentStep.stepNumber}: Column {currentStep.targetCol + 1}
                  </span>
                  <span>{currentStep.description}</span>
                </div>
                <div className="text-xs font-mono text-zinc-500">
                  Pivot |A[{currentStep.pivotRow + 1},{currentStep.targetCol + 1}]| = {currentStep.pivotValue.toFixed(4)}
                </div>
              </div>

              {currentStep.swappedWithRow !== undefined && (
                <div className="flex items-center gap-2 text-xs bg-amber-50/40 border border-amber-800/60 rounded px-2.5 py-1.5 text-amber-300">
                  <ArrowUpDown className="h-3.5 w-3.5 text-amber-700" />
                  <span>
                    <strong>Partial Pivot Swap:</strong> Row {currentStep.pivotRow + 1} ↔ Row {currentStep.swappedWithRow + 1} to maximize numerical stability.
                  </span>
                </div>
              )}

              {currentStep.multipliers.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-mono text-zinc-500">
                  <span className="text-zinc-500 font-sans">Elimination Multipliers:</span>
                  {currentStep.multipliers.map((m, idx) => (
                    <span key={idx} className="bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 px-2 py-0.5 rounded text-zinc-600">
                      m[{m.row + 1},{currentStep.targetCol + 1}] = {m.factor.toFixed(4)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-zinc-500 bg-zinc-50 p-2.5 rounded border border-zinc-200">
              System is at the initial uneliminated state. Click "Next" to step through the elimination stages.
            </div>
          )}

          {/* Augmented Matrix [A | b] Inspector */}
          <div>
            <div className="flex items-center justify-between text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
              <span>Augmented Matrix [ A^(k) | b^(k) ]</span>
              <span className="text-[11px] font-mono text-zinc-500 font-normal">
                {numRows} Rows × {numCols} Variables + 1 RHS
              </span>
            </div>

            <div className="overflow-x-auto border border-zinc-200 rounded-lg bg-zinc-50/90 shadow-inner">
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 bg-white/60 text-zinc-500 text-left">
                    <th className="p-2.5 w-10 text-center font-normal text-zinc-500">Row</th>
                    {Array.from({ length: numCols }).map((_, j) => (
                      <th
                        key={j}
                        className={`p-2.5 text-right font-medium ${
                          currentStep && j === currentStep.targetCol
                            ? 'text-zinc-700 bg-zinc-50/30 border-b-2 border-zinc-900'
                            : 'text-zinc-600'
                        }`}
                      >
                        {xVariables && xVariables[j] ? xVariables[j] : `x${j + 1}`}
                      </th>
                    ))}
                    <th className="p-2.5 text-right font-bold text-amber-700 bg-amber-50/20 border-l border-zinc-200">
                      b (RHS)
                    </th>
                    <th className="p-2.5 text-left font-normal text-zinc-500 pl-4">Constraint Source</th>
                  </tr>
                </thead>
                <tbody>
                  {activeMatrix.map((row, i) => {
                    const isPivotRow = currentStep && i === currentStep.pivotRow;
                    const isEliminatedRow = currentStep && i > currentStep.pivotRow && currentStep.multipliers.some(m => m.row === i);
                    const rowLabel = rowNames && rowNames[i] ? rowNames[i] : `Equation ${i + 1}`;

                    return (
                      <tr
                        key={i}
                        className={`border-b border-zinc-200 transition-colors ${
                          isPivotRow
                            ? 'bg-zinc-50/40 text-cyan-200 font-bold'
                            : isEliminatedRow
                            ? 'bg-white/50 text-zinc-600'
                            : 'hover:bg-white/30 text-zinc-600'
                        }`}
                      >
                        <td className="p-2.5 text-center text-zinc-500 font-mono">{i + 1}</td>
                        {row.map((val, j) => {
                          const isPivotCell = currentStep && i === currentStep.pivotRow && j === currentStep.targetCol;
                          const isZeroed = currentStep && i > currentStep.pivotRow && j <= currentStep.targetCol && Math.abs(val) < 1e-12;

                          return (
                            <td
                              key={j}
                              className={`p-2.5 text-right font-mono ${
                                isPivotCell
                                  ? 'bg-cyan-500/20 text-zinc-700 ring-1 ring-cyan-400 rounded'
                                  : isZeroed
                                  ? 'text-zinc-600'
                                  : 'text-zinc-800'
                              }`}
                            >
                              {Math.abs(val) < 1e-12 ? '0.000' : val.toFixed(3)}
                            </td>
                          );
                        })}
                        <td className="p-2.5 text-right font-mono font-bold text-amber-300 bg-amber-50/10 border-l border-zinc-200">
                          {activeVector[i] !== undefined ? activeVector[i].toFixed(3) : '-'}
                        </td>
                        <td className="p-2.5 text-left text-[11px] text-zinc-500 truncate max-w-[200px] pl-4 font-sans">
                          {rowLabel}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Stepper Timeline Navigation Bar */}
          <div className="flex items-center gap-2 pt-2">
            <span className="text-xs text-zinc-500">Step Timeline:</span>
            <div className="flex-1 flex items-center gap-1 overflow-x-auto py-1">
              {steps.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentStepIdx(idx)}
                  className={`px-2.5 py-1 rounded text-xs font-mono transition-all ${
                    idx === currentStepIdx
                      ? 'bg-cyan-500 text-zinc-950 font-bold shadow-sm'
                      : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-800'
                  }`}
                >
                  k={s.stepNumber}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
