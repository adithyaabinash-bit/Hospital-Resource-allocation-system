import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './Card';
import { Badge } from './Badge';

interface SolverCardProps {
  name: string;
  type: string;
  status: 'converged' | 'running' | 'failed' | 'idle';
  iterations?: number;
  tolerance?: number;
  error?: number;
  timeMs?: number;
  className?: string;
  onClick?: () => void;
}

export function SolverCard({ 
  name, type, status, iterations, tolerance, error, timeMs, className, onClick 
}: SolverCardProps) {
  
  const statusConfig = {
    converged: { label: 'Converged', variant: 'success' as const },
    running: { label: 'Running', variant: 'warning' as const },
    failed: { label: 'Failed', variant: 'error' as const },
    idle: { label: 'Idle', variant: 'default' as const },
  };

  return (
    <Card 
      className={cn(
        "transition-colors",
        onClick && "cursor-pointer hover:border-primary/50",
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="pb-2 flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-base">{name}</CardTitle>
          <p className="text-xs text-muted-foreground mt-1">{type}</p>
        </div>
        <Badge variant={statusConfig[status].variant}>
          {statusConfig[status].label}
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-y-2 text-sm mt-2">
          {iterations !== undefined && (
            <>
              <div className="text-muted-foreground">Iterations</div>
              <div className="text-right font-mono">{iterations}</div>
            </>
          )}
          {tolerance !== undefined && (
            <>
              <div className="text-muted-foreground">Tolerance</div>
              <div className="text-right font-mono">{tolerance.toExponential(2)}</div>
            </>
          )}
          {error !== undefined && (
            <>
              <div className="text-muted-foreground">Final Error</div>
              <div className="text-right font-mono text-zinc-900 font-medium">{error.toExponential(4)}</div>
            </>
          )}
          {timeMs !== undefined && (
            <>
              <div className="text-muted-foreground">Compute Time</div>
              <div className="text-right font-mono">{timeMs.toFixed(2)} ms</div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
