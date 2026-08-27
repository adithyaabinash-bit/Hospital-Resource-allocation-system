import React from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  children: React.ReactNode;
}

export function WarningPanel({ title, children, className, ...props }: PanelProps) {
  return (
    <div className={cn("rounded-lg border border-warning-amber/50 bg-warning-amber/10 p-4", className)} {...props}>
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-warning-amber mt-0.5 shrink-0" />
        <div>
          <h4 className="font-semibold text-warning-amber mb-1">{title}</h4>
          <div className="text-sm text-warning-amber/90">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function ErrorPanel({ title, children, className, ...props }: PanelProps) {
  return (
    <div className={cn("rounded-lg border border-error-red/50 bg-error-red/10 p-4", className)} {...props}>
      <div className="flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-error-red mt-0.5 shrink-0" />
        <div>
          <h4 className="font-semibold text-error-red mb-1">{title}</h4>
          <div className="text-sm text-error-red/90">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function InfoPanel({ title, children, className, ...props }: PanelProps) {
  return (
    <div className={cn("rounded-lg border border-zinc-900/50 bg-cyan-500/10 p-4", className)} {...props}>
      <div className="flex items-start gap-3">
        <Info className="h-5 w-5 text-zinc-900 font-medium mt-0.5 shrink-0" />
        <div>
          <h4 className="font-semibold text-zinc-900 font-medium mb-1">{title}</h4>
          <div className="text-sm text-zinc-900 font-medium/90">{children}</div>
        </div>
      </div>
    </div>
  );
}
