import React from 'react';
import { cn } from '@/lib/utils';

interface MatrixTableProps {
  data: number[][];
  rowLabels?: string[];
  colLabels?: string[];
  className?: string;
  precision?: number;
}

export function MatrixTable({ data, rowLabels, colLabels, className, precision = 4 }: MatrixTableProps) {
  return (
    <div className={cn("overflow-auto font-mono text-xs border border-border rounded", className)}>
      <table className="w-full border-collapse">
        {colLabels && (
          <thead>
            <tr>
              {rowLabels && <th className="p-2 border-b border-r border-border bg-muted/30"></th>}
              {colLabels.map((lbl, i) => (
                <th key={i} className="p-2 border-b border-border bg-muted/30 text-muted-foreground font-medium text-right">
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {data.map((row, i) => (
            <tr key={i} className="hover:bg-muted/20">
              {rowLabels && (
                <td className="p-2 border-r border-border bg-muted/30 text-muted-foreground font-medium whitespace-nowrap">
                  {rowLabels[i]}
                </td>
              )}
              {row.map((val, j) => {
                // Color coding based on value
                let colorClass = "text-foreground";
                if (Math.abs(val) < 1e-10) colorClass = "text-muted-foreground/30"; // near zero
                else if (val < 0) colorClass = "text-error-red/80"; // negative
                
                return (
                  <td key={j} className={cn("p-2 text-right border-border", j > 0 && "border-l", colorClass)}>
                    {val === 0 ? "0" : val.toExponential(precision)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
