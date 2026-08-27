import React, { useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';

interface MatrixSpyPlotProps {
  matrix: number[][];
  title?: string;
  className?: string;
}

export function MatrixSpyPlot({
  matrix,
  title = 'Sparsity Pattern (Spy Plot)',
  className
}: MatrixSpyPlotProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const m = matrix.length;
  const n = m > 0 ? matrix[0].length : 0;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || m === 0 || n === 0) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear background (deep navy/charcoal)
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, width, height);

    // Padding
    const pad = 24;
    const plotWidth = width - pad * 2;
    const plotHeight = height - pad * 2;

    const cellW = plotWidth / n;
    const cellH = plotHeight / m;

    // Draw Grid border
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, plotWidth, plotHeight);

    // Count non-zeros
    let nnz = 0;

    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        const val = matrix[i][j];
        if (Math.abs(val) > 1e-9) {
          nnz++;
          const x = pad + j * cellW;
          const y = pad + i * cellH;

          // Color based on positive / negative
          ctx.fillStyle = val > 0 ? '#06b6d4' : '#f43f5e';
          
          if (cellW > 3 && cellH > 3) {
            ctx.fillRect(x + 0.5, y + 0.5, Math.max(1, cellW - 1), Math.max(1, cellH - 1));
          } else {
            ctx.fillRect(x, y, Math.max(1, cellW), Math.max(1, cellH));
          }
        }
      }
    }

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('1', pad, pad - 8);
    ctx.fillText(`${n}`, pad + plotWidth - 14, pad - 8);
    ctx.fillText('1', 6, pad + 10);
    ctx.fillText(`${m}`, 4, pad + plotHeight);

  }, [matrix, m, n]);

  const totalElements = m * n;
  let nonZeroCount = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(matrix[i][j]) > 1e-9) nonZeroCount++;
    }
  }
  const sparsity = totalElements > 0 
    ? (((totalElements - nonZeroCount) / totalElements) * 100).toFixed(1)
    : '0';

  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-700">{title}</h4>
          <p className="text-[11px] text-zinc-500 font-mono">
            {m} × {n} matrix • nnz = {nonZeroCount} ({sparsity}% sparse)
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono text-zinc-600">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-cyan-500 inline-block" />
            <span>Non-Zero (+)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-rose-500 inline-block" />
            <span>Non-Zero (-)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-xs bg-white border border-zinc-200 shadow-sm hover:shadow-md transition-all duration-300 inline-block" />
            <span>Zero</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center p-3 bg-white/80 rounded-lg border border-zinc-200">
        <canvas
          ref={canvasRef}
          width={380}
          height={380}
          className="rounded border border-zinc-200 shadow-inner max-w-full h-auto"
        />
      </div>
    </div>
  );
}
