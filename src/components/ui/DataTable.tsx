import React from 'react';
import { cn } from '@/lib/utils';

interface DataTableProps extends React.HTMLAttributes<HTMLTableElement> {
  headers: React.ReactNode[];
  rows: React.ReactNode[][];
}

export function DataTable({ headers, rows, className, ...props }: DataTableProps) {
  return (
    <div className="w-full overflow-auto rounded-md border border-border">
      <table className={cn("w-full caption-bottom text-sm", className)} {...props}>
        <thead className="[&_tr]:border-b [&_tr]:border-border bg-muted/50">
          <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
            {headers.map((header, i) => (
              <th key={i} className="h-10 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
              {row.map((cell, j) => (
                <td key={j} className="p-4 align-middle [&:has([role=checkbox])]:pr-0">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
