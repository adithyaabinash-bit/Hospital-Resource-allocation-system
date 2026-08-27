import React from 'react';
import { LinearSystem } from '../../types/numerical';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Calculator, Info, Check, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LinearSystemEquationViewProps {
  system: LinearSystem;
  className?: string;
}

export function LinearSystemEquationView({ system, className }: LinearSystemEquationViewProps) {
  const { A, b, xVariables, rowNames, source } = system;
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;

  if (m === 0 || n === 0) {
    return (
      <Card className={cn("border-zinc-200 bg-white/40 p-6 text-center text-zinc-500", className)}>
        No active linear equations in current system. Select constraints or load a matrix preset.
      </Card>
    );
  }

  return (
    <Card className={cn("border-zinc-200 bg-white/50 space-y-4", className)}>
      <CardHeader className="pb-2 border-b border-zinc-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle className="text-base font-semibold text-zinc-900 flex items-center gap-2">
                <Calculator className="h-4 w-4 text-zinc-900 font-medium" />
                {source === 'optimization_derived' ? (
                  <span className="text-zinc-700">
                    Linear system derived from selected optimization constraints
                  </span>
                ) : (
                  <span>{system.name}</span>
                )}
              </CardTitle>
              <Badge variant="outline" className="font-mono text-[11px] border-zinc-300/60 text-zinc-900 font-medium">
                A ({m}×{n}) · x ({n}×1) = b ({m}×1)
              </Badge>
            </div>
            <p className="text-xs text-zinc-600 mt-1">{system.description}</p>
          </div>

          {source === 'optimization_derived' && (
            <Badge variant="secondary" className="bg-zinc-50/80 text-zinc-700 border-zinc-300/50">
              Active Optimization Subsystem
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Mathematical Disclaimer / Clarification */}
        {source === 'optimization_derived' && (
          <div className="p-3 rounded-lg bg-blue-950/20 border border-blue-900/40 flex items-start gap-2.5 text-xs text-blue-200/90 leading-relaxed">
            <Info className="h-4 w-4 text-zinc-900 font-medium shrink-0 mt-0.5" />
            <div>
              <strong className="text-zinc-700">Mathematical Model Context:</strong> This linear system <span className="font-mono font-bold text-white">Ax = b</span> is an equality subsystem constructed from the active/binding constraints identified at the optimal hospital allocation point. It isolates the tight resource balance equations for numerical linear algebra analysis and solver condition investigation. It does <em>not</em> claim to represent the entire LP/MILP problem, which includes inequality constraints and objective gradients.
            </div>
          </div>
        )}

        {/* Matrix Equation Visual Block: A · x = b */}
        <div className="p-4 rounded-lg bg-zinc-50 border border-zinc-200 overflow-x-auto">
          <div className="flex items-center justify-start gap-3 min-w-max font-mono text-xs">
            {/* Matrix A */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-sans font-medium text-zinc-900 font-medium mb-1">Matrix A ({m}×{n})</span>
              <div className="relative px-2 py-1 border-l-2 border-r-2 border-zinc-900/70 rounded-xs bg-white/80">
                <table className="border-collapse">
                  <tbody>
                    {A.map((row, i) => (
                      <tr key={i}>
                        {row.map((val, j) => (
                          <td key={j} className="px-2 py-1 text-center text-zinc-800 min-w-[48px]">
                            {Math.abs(val) < 1e-6 ? (
                              <span className="text-zinc-600">0</span>
                            ) : Number.isInteger(val) ? (
                              val
                            ) : (
                              val.toFixed(2)
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Multiply symbol */}
            <div className="text-lg text-zinc-500 font-bold px-1 self-center">·</div>

            {/* Vector x */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-sans font-medium text-amber-700 mb-1">Vector x ({n}×1)</span>
              <div className="relative px-2 py-1 border-l-2 border-r-2 border-amber-500/70 rounded-xs bg-white/80">
                <table className="border-collapse">
                  <tbody>
                    {xVariables.map((v, i) => (
                      <tr key={i}>
                        <td className="px-2 py-1 text-center text-amber-300 font-medium whitespace-nowrap">
                          {v}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Equals symbol */}
            <div className="text-lg text-zinc-500 font-bold px-1 self-center">=</div>

            {/* Vector b */}
            <div className="flex flex-col items-center">
              <span className="text-[11px] font-sans font-medium text-emerald-700 mb-1">Vector b ({m}×1)</span>
              <div className="relative px-2 py-1 border-l-2 border-r-2 border-emerald-500/70 rounded-xs bg-white/80">
                <table className="border-collapse">
                  <tbody>
                    {b.map((val, i) => (
                      <tr key={i}>
                        <td className="px-3 py-1 text-center text-emerald-300 font-semibold min-w-[50px]">
                          {Number.isInteger(val) ? val : val.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Row Equations Breakdown */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-zinc-700 uppercase tracking-wider">
            Expanded System Equations:
          </div>
          <div className="space-y-1.5 font-mono text-xs">
            {A.map((row, i) => {
              const terms = row
                .map((coeff, j) => {
                  if (Math.abs(coeff) < 1e-6) return null;
                  const sign = coeff > 0 ? (j === 0 || termsAreEmptySoFar(row, j) ? '' : '+ ') : '- ';
                  const absCoeff = Math.abs(coeff);
                  const coeffStr = absCoeff === 1 ? '' : Number.isInteger(absCoeff) ? `${absCoeff}` : absCoeff.toFixed(2);
                  return `${sign}${coeffStr}${xVariables[j] || `x_${j + 1}`}`;
                })
                .filter(Boolean);

              return (
                <div 
                  key={i} 
                  className="flex flex-wrap items-center justify-between p-2 rounded bg-zinc-50 border border-zinc-200 hover:border-zinc-750 transition-colors gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500 min-w-[90px] text-[11px] font-sans truncate" title={rowNames[i] || `Eq ${i + 1}`}>
                      {rowNames[i] || `Eq ${i + 1}`}:
                    </span>
                    <span className="text-zinc-800">
                      {terms.length > 0 ? terms.join(' ') : '0'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-zinc-500">=</span>
                    <span className="text-emerald-700 font-semibold">{b[i]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function termsAreEmptySoFar(row: number[], currentIndex: number): boolean {
  for (let k = 0; k < currentIndex; k++) {
    if (Math.abs(row[k]) > 1e-6) return false;
  }
  return true;
}
