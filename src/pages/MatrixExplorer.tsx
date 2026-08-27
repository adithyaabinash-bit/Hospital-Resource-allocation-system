import React, { useState } from 'react';
import { useNumericalSystem } from '@/store/NumericalSystemContext';
import { MatrixValidationCard } from '@/components/numerical/MatrixValidationCard';
import { MatrixHeatmap } from '@/components/numerical/MatrixHeatmap';
import { MatrixSpyPlot } from '@/components/numerical/MatrixSpyPlot';
import { MATRIX_PRESETS } from '@/engine/numerical/presets';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { 
  FileBox, 
  Flame, 
  Grid, 
  Activity, 
  Layers, 
  Sparkles, 
  Info,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Maximize2
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function MatrixExplorer() {
  const { system, properties, loadPreset } = useNumericalSystem();
  const [viewMode, setViewMode] = useState<'heatmap' | 'spy' | 'both'>('both');

  const { A, xVariables, rowNames } = system;
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;

  // Row Dominance Analysis
  const rowDominanceData = A.map((row, i) => {
    const diag = Math.abs(row[i] || 0);
    let offDiag = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) offDiag += Math.abs(row[j]);
    }
    const isDominant = diag >= offDiag;
    const isStrict = diag > offDiag;
    const ratio = offDiag > 0 ? (diag / offDiag) : (diag > 0 ? Infinity : 0);
    return {
      rowIdx: i,
      rowName: rowNames[i] || `Row ${i + 1}`,
      diag,
      offDiag,
      ratio,
      isDominant,
      isStrict
    };
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2.5">
            <FileBox className="h-6 w-6 text-zinc-900 font-medium" />
            Matrix Structural Explorer & Sparsity Lab
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Analyze condition numbers, diagonal dominance, sparsity patterns, and spectral properties of system matrices.
          </p>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 bg-zinc-50 p-1 rounded-lg border border-zinc-200 self-start">
          <Button
            variant={viewMode === 'both' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('both')}
            className={cn("text-xs gap-1.5", viewMode === 'both' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Sliders className="h-3.5 w-3.5" />
            Combined
          </Button>
          <Button
            variant={viewMode === 'heatmap' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('heatmap')}
            className={cn("text-xs gap-1.5", viewMode === 'heatmap' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Flame className="h-3.5 w-3.5" />
            Heatmap
          </Button>
          <Button
            variant={viewMode === 'spy' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('spy')}
            className={cn("text-xs gap-1.5", viewMode === 'spy' && "bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm hover:bg-zinc-800 text-white")}
          >
            <Grid className="h-3.5 w-3.5" />
            Spy Plot
          </Button>
        </div>
      </div>

      {/* Quick Matrix Benchmark Switcher */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider shrink-0 mr-1">
          Quick Preset:
        </span>
        {MATRIX_PRESETS.map((p) => {
          const isCurrent = system.id === p.id;
          return (
            <button
              key={p.id}
              onClick={() => loadPreset(p.id)}
              className={cn(
                "px-2.5 py-1 rounded-md text-xs font-mono transition-all shrink-0 border",
                isCurrent 
                  ? "bg-zinc-50 border-zinc-900 text-zinc-700 font-semibold shadow-xs" 
                  : "bg-zinc-50 border-zinc-200 text-zinc-600 hover:text-zinc-800 hover:border-zinc-300"
              )}
            >
              {p.name.split('(')[0].trim()}
            </button>
          );
        })}
      </div>

      {/* Main Validation & Conditioning Overview */}
      <MatrixValidationCard properties={properties} />

      {/* Visualization Grid (Heatmap & Spy Plot) */}
      <div className={cn("grid gap-6", viewMode === 'both' ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1")}>
        {/* Heatmap Visualizer */}
        {(viewMode === 'heatmap' || viewMode === 'both') && (
          <Card className="border-zinc-200 bg-white shadow-sm">
            <CardHeader className="pb-3 border-b border-zinc-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <Flame className="h-4 w-4 text-zinc-900 font-medium" />
                  Coefficient Heatmap ({m}×{n})
                </CardTitle>
                <Badge variant="outline" className="font-mono text-[10px] border-zinc-300">
                  {properties.nnz} Non-Zero Elements
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <MatrixHeatmap
                matrix={A}
                rowNames={rowNames}
                colNames={xVariables}
              />
            </CardContent>
          </Card>
        )}

        {/* Spy Plot Sparsity Visualizer */}
        {(viewMode === 'spy' || viewMode === 'both') && (
          <Card className="border-zinc-200 bg-white shadow-sm">
            <CardHeader className="pb-3 border-b border-zinc-200">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                  <Grid className="h-4 w-4 text-zinc-900 font-medium" />
                  Sparsity Spy Plot Pattern
                </CardTitle>
                <Badge variant="outline" className="font-mono text-[10px] border-zinc-300/80 text-zinc-900 font-medium">
                  {properties.sparsity}% Sparse
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <MatrixSpyPlot
                matrix={A}
                title="Matrix Non-Zero Distribution"
              />
            </CardContent>
          </Card>
        )}
      </div>

      {/* Row Diagonal Dominance & Norm Breakdown (if square) */}
      {properties.isSquare && (
        <Card className="border-zinc-200 bg-white shadow-sm">
          <CardHeader className="pb-3 border-b border-zinc-200">
            <CardTitle className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-zinc-900 font-medium" />
              Row-by-Row Diagonal Dominance Analysis (|A_ii| vs Σ |A_ij|)
            </CardTitle>
            <p className="text-xs text-zinc-600">
              Essential for determining convergence guarantees of classical iterative solvers (Jacobi & Gauss-Seidel).
            </p>
          </CardHeader>
          <CardContent className="p-4 overflow-x-auto">
            <table className="w-full text-xs font-mono text-left border-collapse">
              <thead>
                <tr className="bg-zinc-100 text-zinc-600 border-b border-zinc-200">
                  <th className="p-2.5">Row</th>
                  <th className="p-2.5 text-right">Diagonal |A_ii|</th>
                  <th className="p-2.5 text-right">Off-Diagonal Sum Σ|A_ij|</th>
                  <th className="p-2.5 text-right">Ratio (|A_ii| / Σ)</th>
                  <th className="p-2.5 text-center">Row Dominance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-850">
                {rowDominanceData.map((row) => (
                  <tr key={row.rowIdx} className="hover:bg-zinc-100">
                    <td className="p-2.5 text-zinc-700 font-sans font-medium">
                      {row.rowName}
                    </td>
                    <td className="p-2.5 text-right text-zinc-900 font-medium font-bold">
                      {row.diag.toFixed(2)}
                    </td>
                    <td className="p-2.5 text-right text-zinc-600">
                      {row.offDiag.toFixed(2)}
                    </td>
                    <td className="p-2.5 text-right font-bold">
                      <span className={cn(row.ratio > 1 ? "text-emerald-700" : row.ratio === 1 ? "text-zinc-900 font-medium" : "text-amber-700")}>
                        {row.ratio === Infinity ? '∞' : row.ratio.toFixed(2)}
                      </span>
                    </td>
                    <td className="p-2.5 text-center">
                      {row.isStrict ? (
                        <Badge variant="default" className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px]">
                          Strictly Dominant (&gt;)
                        </Badge>
                      ) : row.isDominant ? (
                        <Badge variant="secondary" className="bg-zinc-50 text-zinc-700 border-zinc-300 text-[10px]">
                          Weakly Dominant (=)
                        </Badge>
                      ) : (
                        <Badge variant="warning" className="text-[10px]">
                          Not Dominant (&lt;)
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {/* Diagnostics List */}
      <Card className="border-zinc-200 bg-white shadow-sm">
        <CardHeader className="pb-2 border-b border-zinc-200">
          <CardTitle className="text-xs font-semibold uppercase tracking-wider text-zinc-600 flex items-center gap-2">
            <Info className="h-4 w-4 text-zinc-900 font-medium" />
            Computed Algebraic Diagnostics Log
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <ul className="space-y-1.5 font-mono text-xs text-zinc-700">
            {properties.diagnostics.map((diag, idx) => (
              <li key={idx} className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0" />
                <span>{diag}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
