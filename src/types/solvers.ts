export type DirectSolverMethod = 'gaussian_elimination' | 'lu_decomposition' | 'qr_householder';

export type DirectSolverStatus = 
  | 'success' 
  | 'singular' 
  | 'near_singular' 
  | 'incompatible_dimensions' 
  | 'underdetermined' 
  | 'failed';

export interface EliminationStep {
  stepNumber: number;
  pivotRow: number;
  targetCol: number;
  pivotValue: number;
  swappedWithRow?: number;
  description: string;
  multipliers: { row: number; factor: number }[];
  matrixState: number[][]; // State of A after this step
  vectorState: number[];   // State of b after this step
}

export interface LUSolutionData {
  L: number[][];           // Unit lower triangular matrix (L_ii = 1)
  U: number[][];           // Upper triangular matrix
  P: number[][];           // Permutation matrix
  pivotIndices: number[];  // Row permutation mapping
  numSwaps: number;
  detA: number;
  forwardSteps?: { step: number; eq: string; yVal: number }[];
  backwardSteps?: { step: number; eq: string; xVal: number }[];
}

export interface QRSolutionData {
  Q: number[][];           // Orthogonal matrix (m x m)
  R: number[][];           // Upper triangular matrix (m x n)
  isOrthogonal: boolean;
  orthogonalityError: number; // ||Q^T Q - I||_inf
  householderVectors?: number[][];
  cVector?: number[];      // Q^T * b
  leastSquaresResidualNorm?: number; // ||c_2||_2 for overdetermined systems
}

export interface DirectSolverResult {
  method: DirectSolverMethod;
  methodName: string;
  status: DirectSolverStatus;
  statusMessage: string;
  solution: number[] | null;
  residual: number[];
  residualNorm: number;          // ||b - Ax||_2
  relativeResidual: number;      // ||b - Ax||_2 / ||b||_2
  backwardError: number;         // ||r||_2 / (||A||_F * ||x||_2 + ||b||_2)
  forwardErrorEst?: number;      // kappa_inf * relativeResidual
  runtimeMs: number;
  flops: number;
  warnings: string[];
  diagnostics: string[];
  isLeastSquares: boolean;
  leastSquaresResidualNorm?: number;
  eliminationSteps?: EliminationStep[];
  luData?: LUSolutionData;
  qrData?: QRSolutionData;
}

export interface DirectSolverOptions {
  pivotTolerance?: number;       // Minimum pivot threshold, default 1e-12
  trackSteps?: boolean;          // Record elimination step-by-step
  recordFactorization?: boolean; // Keep explicit matrices
}

export interface SolverTestCase {
  id: string;
  name: string;
  category: 'Exact 2x2' | 'Diagonally Dominant 3x3' | 'Hospital 4x4' | 'Ill-Conditioned Hilbert' | 'Overdetermined Least Squares' | 'Singular Matrix' | 'Repeated RHS';
  description: string;
  A: number[][];
  b: number[];
  expectedSolution?: number[];
  expectedStatus: DirectSolverStatus;
  tolerance?: number;
}

export interface TestCaseResult {
  testCase: SolverTestCase;
  results: {
    [key in DirectSolverMethod]?: {
      status: DirectSolverStatus;
      passed: boolean;
      errorMsg?: string;
      maxAbsoluteError?: number;
      runtimeMs: number;
    };
  };
  allPassed: boolean;
}
