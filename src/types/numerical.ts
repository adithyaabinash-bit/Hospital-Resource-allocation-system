export type SystemSource = 'optimization_derived' | 'manual' | 'preset' | 'file_upload';

export interface DerivedConstraintSource {
  id: string;
  name: string;
  category: 'Resource Capacity' | 'Demand Limit' | 'Lower Bound' | 'Upper Bound' | 'Custom';
  equationLatex: string;
  coefficients: number[];
  rhs: number;
  slack: number;
  isBinding: boolean;
  selected: boolean;
}

export interface LinearSystem {
  id: string;
  name: string;
  description: string;
  source: SystemSource;
  A: number[][]; // m x n matrix
  b: number[];   // m x 1 vector
  xVariables: string[]; // n variable labels (e.g. x1, x2, Emergency, ICU, etc.)
  rowNames: string[];   // m row labels (e.g. Bed Capacity, Doctor Hours, etc.)
  sourceConstraints?: DerivedConstraintSource[];
  createdAt: string;
}

export type ConditionQuality = 'well_conditioned' | 'moderate' | 'ill_conditioned' | 'singular' | 'non_square';

export interface MatrixProperties {
  rows: number; // m
  cols: number; // n
  isSquare: boolean;
  rank: number;
  isFullRank: boolean;
  isSingular: boolean;
  isNearSingular: boolean;
  nearSingularReason?: string;
  determinant?: number;
  conditionNumberEst?: number; // kappa_inf(A)
  conditionQuality: ConditionQuality;
  sparsity: number; // 0 to 100 percentage
  nnz: number; // number of non-zero elements
  zeroRows: number[];
  zeroCols: number[];
  isSymmetric: boolean;
  isDiagonallyDominant: boolean;
  isStrictlyDiagonallyDominant: boolean;
  isPositiveDefiniteEstimate?: boolean;
  minPivotRatio?: number;
  warnings: string[];
  diagnostics: string[];
}
