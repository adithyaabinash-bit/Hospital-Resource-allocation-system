import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from './Card';

interface ResourceUtilizationCardProps {
  title: string;
  used: number;
  total: number;
  unit: string;
  className?: string;
}

export function ResourceUtilizationCard({ title, used, total, unit, className }: ResourceUtilizationCardProps) {
  const percentage = total > 0 ? (used / total) * 100 : 0;
  
  let statusColor = "bg-primary";
  if (percentage >= 90) statusColor = "bg-error-red";
  else if (percentage >= 75) statusColor = "bg-warning-amber";
  else if (percentage <= 30) statusColor = "bg-cyan-400"; // underutilized

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between items-end mb-2">
          <div className="text-2xl font-bold">{used}<span className="text-sm font-normal text-muted-foreground ml-1">/ {total} {unit}</span></div>
          <div className="text-sm font-medium">{percentage.toFixed(1)}%</div>
        </div>
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div 
            className={cn("h-full rounded-full transition-all duration-500", statusColor)} 
            style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
          />
        </div>
      </CardContent>
    </Card>
  );
}
