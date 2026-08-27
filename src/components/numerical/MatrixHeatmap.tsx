import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';

interface MatrixHeatmapProps {
  matrix: number[][];
  rowNames?: string[];
  colNames?: string[];
  maxDisplayDim?: number;
  className?: string;
}

export function MatrixHeatmap({
  matrix,
  rowNames,
  colNames,
  maxDisplayDim = 15,
  className
}: MatrixHeatmapProps) {
  const m = matrix.length;
  const n = m > 0 ? matrix[0].length : 0;

  // Find min, max, and max absolute value for color normalization
  const { minVal, maxVal, maxAbs } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    let absMax = 0;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const v = matrix[i][j];
        if (v < min) min = v;
        if (v > max) max = v;
        if (Math.abs(v) > absMax) absMax = Math.abs(v);
      }
    }

    if (min === Infinity) min = 0;
    if (max === -Infinity) max = 0;
    if (absMax === 0) absMax = 1;

    return { minVal: min, maxVal: max, maxAbs: absMax };
  }, [matrix, m, n]);

  // Color generator for cell value
  const getCellColor = (val: number) => {
    if (Math.abs(val) < 1e-9) {
      return 'bg-zinc-50 text-zinc-600 border-zinc-200/40';
    }

    const intensity = Math.min(1, Math.abs(val) / maxAbs);

    if (val > 0) {
      // Blue/Cyan scale for positive
      if (intensity > 0.75) return 'bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm/90 text-white font-bold border-zinc-900';
      if (intensity > 0.5) return 'bg-cyan-700/70 text-cyan-100 border-cyan-600/60';
      if (intensity > 0.25) return 'bg-zinc-100/60 text-cyan-200 border-zinc-300/50';
      return 'bg-zinc-50/40 text-zinc-700 border-zinc-200/40';
    } else {
      // Red/Rose scale for negative
      if (intensity > 0.75) return 'bg-rose-600/90 text-white font-bold border-rose-500';
      if (intensity > 0.5) return 'bg-rose-700/70 text-rose-100 border-rose-600/60';
      if (intensity > 0.25) return 'bg-rose-900/60 text-rose-200 border-rose-200/50';
      return 'bg-rose-950/40 text-rose-700 border-rose-900/40';
    }
  };

  if (m === 0 || n === 0) {
    return <div className="text-xs text-muted-foreground p-4 text-center">Empty matrix</div>;
  }

  // If matrix is too large for cell rendering, warn and clip or suggest spy plot
  const displayRows = Math.min(m, maxDisplayDim);
  const displayCols = Math.min(n, maxDisplayDim);
  const isClipped = m > maxDisplayDim || n > maxDisplayDim;

  return (
    <div className={cn("space-y-3", className)}>
      <div className="overflow-x-auto p-1 max-h-[500px]">
        <table className="border-collapse font-mono text-xs select-none">
          <thead>
            <tr>
              <th className="p-1.5 text-[10px] text-zinc-500 text-left font-normal bg-white/40 sticky left-0 z-10">
                i \ j
              </th>
              {Array.from({ length: displayCols }, (_, j) => (
                <th
                  key={j}
                  className="p-1.5 min-w-[54px] text-center text-[11px] font-medium text-zinc-900 font-medium/90 border-b border-zinc-200 bg-white/40"
                  title={colNames ? colNames[j] : `x_${j + 1}`}
                >
                  {colNames && colNames[j] ? (
                    <span className="truncate block max-w-[70px]">{colNames[j]}</span>
                  ) : (
                    `x${j + 1}`
                  )}
                </th>
              ))}
              {isClipped && <th className="p-1.5 text-zinc-600 font-normal">...</th>}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: displayRows }, (_, i) => (
              <tr key={i} className="hover:bg-zinc-100 transition-colors">
                <td 
                  className="p-1.5 text-[11px] font-medium text-zinc-600 border-r border-zinc-200 bg-white/80 sticky left-0 z-10 whitespace-nowrap"
                  title={rowNames ? rowNames[i] : `Row ${i + 1}`}
                >
                  {rowNames && rowNames[i] ? (
                    <span className="truncate block max-w-[120px]">{rowNames[i]}</span>
                  ) : (
                    `Row ${i + 1}`
                  )}
                </td>
                {Array.from({ length: displayCols }, (_, j) => {
                  const val = matrix[i][j];
                  const colorClass = getCellColor(val);
                  return (
                    <td key={j} className="p-0.5 text-center">
                      <div
                        className={cn(
                          "h-8 min-w-[54px] flex items-center justify-center rounded border text-[11px] px-1 transition-transform hover:scale-105 cursor-pointer shadow-xs",
                          colorClass
                        )}
                        title={`A[${i + 1}, ${j + 1}] = ${val}`}
                      >
                        {Math.abs(val) < 1e-9 ? '0' : Math.abs(val) < 0.01 || Math.abs(val) >= 1000 ? val.toExponential(1) : val.toFixed(Number.isInteger(val) ? 0 : 2)}
                      </div>
                    </td>
                  );
                })}
                {isClipped && <td className="p-1 text-zinc-600 text-center">...</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend & Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-zinc-600 pt-1 border-t border-zinc-200/60 font-mono">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">Value Heat Scale:</span>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-rose-600/90 inline-block" />
            <span className="text-rose-400">Negative ({minVal < 0 ? minVal.toFixed(1) : '0'})</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-zinc-900 inline-block border border-zinc-200" />
            <span className="text-zinc-500">Zero (0)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded bg-zinc-900 text-white hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 shadow-sm/90 inline-block" />
            <span className="text-zinc-900 font-medium">Positive (+{maxVal.toFixed(1)})</span>
          </div>
        </div>

        {isClipped && (
          <span className="text-amber-700/90">
            Preview clipped to {displayRows}×{displayCols} (full dimension: {m}×{n}). View Spy Plot for full pattern.
          </span>
        )}
      </div>
    </div>
  );
}
