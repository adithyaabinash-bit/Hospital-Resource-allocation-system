import React from 'react';
import { MatrixProperties } from '../../types/numerical';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Activity, 
  Layers, 
  Zap, 
  ShieldAlert,
  Info
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface MatrixValidationCardProps {
  properties: MatrixProperties;
  className?: string;
}

export function MatrixValidationCard({ properties, className }: MatrixValidationCardProps) {
  const {
    rows,
    cols,
    isSquare,
    rank,
    isFullRank,
    isSingular,
    isNearSingular,
    nearSingularReason,
    determinant,
    conditionNumberEst,
    conditionQuality,
    sparsity,
    nnz,
    zeroRows,
    zeroCols,
    isSymmetric,
    isDiagonallyDominant,
    isStrictlyDiagonallyDominant,
    isPositiveDefiniteEstimate,
    warnings,
    diagnostics
  } = properties;

  const getConditionBadge = () => {
    if (conditionQuality === 'singular') {
      return <Badge variant="destructive">Singular (κ = ∞)</Badge>;
    }
    if (conditionQuality === 'ill_conditioned') {
      return <Badge variant="warning">Ill-Conditioned (κ ≈ {conditionNumberEst?.toExponential(1)})</Badge>;
    }
    if (conditionQuality === 'moderate') {
      return <Badge variant="secondary" className="border-amber-500/40 text-amber-300">Moderate (κ ≈ {conditionNumberEst?.toFixed(1)})</Badge>;
    }
    if (conditionQuality === 'well_conditioned') {
      return <Badge variant="default" className="bg-emerald-900/60 text-emerald-300 border-emerald-500/50">Well-Conditioned (κ ≈ {conditionNumberEst?.toFixed(2)})</Badge>;
    }
    return <Badge variant="outline">Non-Square ({rows}×{cols})</Badge>;
  };

  return (
    <Card className={cn("border-zinc-200 bg-white shadow-sm", className)}>
      <CardHeader className="pb-3 border-b border-zinc-200">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-zinc-900">
            <Activity className="h-4 w-4 text-zinc-900 font-medium" />
            Matrix Structural Validation & Condition Diagnostics
          </CardTitle>
          <div>{getConditionBadge()}</div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* Critical Warnings / Near-Singularity Alert */}
        {warnings.length > 0 && (
          <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-50/20 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
              Numerical Stability & Singularity Warnings
            </div>
            <ul className="text-xs text-amber-200/90 space-y-1 list-disc list-inside font-mono">
              {warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Diagnostic Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
          {/* Dimension */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200">
            <div className="text-[10px] uppercase text-zinc-500 font-sans font-medium">Dimensions</div>
            <div className="text-sm font-bold text-zinc-800 mt-0.5">
              {rows} × {cols}
            </div>
            <div className="text-[10px] text-zinc-900 font-medium/90 mt-0.5">
              {isSquare ? 'Square System' : 'Rectangular System'}
            </div>
          </div>

          {/* Matrix Rank */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200">
            <div className="text-[10px] uppercase text-zinc-500 font-sans font-medium">Rank</div>
            <div className="text-sm font-bold text-zinc-800 mt-0.5">
              {rank} / {Math.min(rows, cols)}
            </div>
            <div className={cn("text-[10px] mt-0.5 flex items-center gap-1", isFullRank ? "text-emerald-700" : "text-rose-400")}>
              {isFullRank ? <CheckCircle2 className="h-3 w-3 inline" /> : <XCircle className="h-3 w-3 inline" />}
              {isFullRank ? 'Full Rank' : 'Rank Deficient'}
            </div>
          </div>

          {/* Determinant */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200">
            <div className="text-[10px] uppercase text-zinc-500 font-sans font-medium">Determinant</div>
            <div className="text-sm font-bold text-zinc-800 mt-0.5">
              {determinant !== undefined 
                ? (Math.abs(determinant) < 1e-4 || Math.abs(determinant) >= 10000) 
                  ? determinant.toExponential(3) 
                  : determinant.toFixed(4)
                : 'N/A (m ≠ n)'}
            </div>
            <div className={cn("text-[10px] mt-0.5", isSingular ? "text-rose-400" : "text-emerald-700")}>
              {isSingular ? 'det(A) = 0 (Singular)' : 'det(A) ≠ 0 (Invertible)'}
            </div>
          </div>

          {/* Sparsity */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200">
            <div className="text-[10px] uppercase text-zinc-500 font-sans font-medium">Sparsity</div>
            <div className="text-sm font-bold text-zinc-800 mt-0.5">
              {sparsity}%
            </div>
            <div className="text-[10px] text-zinc-600 mt-0.5">
              {nnz} non-zero of {rows * cols}
            </div>
          </div>
        </div>

        {/* Structural Matrix Attributes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          {/* Symmetry */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200 flex items-center justify-between">
            <span className="text-zinc-600">Symmetry (A = Aᵀ):</span>
            <span className={cn("font-mono font-semibold", isSymmetric ? "text-zinc-900 font-medium" : "text-zinc-600")}>
              {isSymmetric ? 'Symmetric' : 'Asymmetric'}
            </span>
          </div>

          {/* Diagonal Dominance */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200 flex items-center justify-between">
            <span className="text-zinc-600">Diag Dominance:</span>
            <span className={cn("font-mono font-semibold", isStrictlyDiagonallyDominant ? "text-emerald-700" : isDiagonallyDominant ? "text-zinc-900 font-medium" : "text-zinc-600")}>
              {isStrictlyDiagonallyDominant ? 'Strict' : isDiagonallyDominant ? 'Weak' : 'None'}
            </span>
          </div>

          {/* Positive Definite */}
          <div className="p-2.5 rounded-md bg-zinc-50 border border-zinc-200 flex items-center justify-between">
            <span className="text-zinc-600">Definiteness:</span>
            <span className={cn("font-mono font-semibold", isPositiveDefiniteEstimate ? "text-emerald-700" : "text-zinc-600")}>
              {isPositiveDefiniteEstimate === true ? 'SPD (xᵀAx > 0)' : isPositiveDefiniteEstimate === false ? 'Not SPD' : 'N/A'}
            </span>
          </div>
        </div>

        {/* Zero Rows / Zero Columns Indicator if any */}
        {(zeroRows.length > 0 || zeroCols.length > 0) && (
          <div className="flex flex-wrap gap-2 text-xs">
            {zeroRows.length > 0 && (
              <Badge variant="destructive" className="font-mono text-[10px]">
                Zero Row(s): {zeroRows.map(r => `Row ${r + 1}`).join(', ')}
              </Badge>
            )}
            {zeroCols.length > 0 && (
              <Badge variant="warning" className="font-mono text-[10px]">
                Zero Col(s): {zeroCols.map(c => `Col ${c + 1}`).join(', ')}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
