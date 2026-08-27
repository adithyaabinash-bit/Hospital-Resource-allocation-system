import { 
  DirectSolverMethod, 
  DirectSolverStatus, 
  DirectSolverResult, 
  DirectSolverOptions,
  EliminationStep,
  LUSolutionData,
  QRSolutionData
} from '../../types/solvers';

const DEFAULT_PIVOT_TOL = 1e-12;

// ==========================================
// Vector and Matrix Helper Functions
// ==========================================

export function vecNorm2(v: number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i] * v[i];
  }
  return Math.sqrt(sum);
}

export function vecNormInf(v: number[]): number {
  let max = 0;
  for (let i = 0; i < v.length; i++) {
    const abs = Math.abs(v[i]);
    if (abs > max) max = abs;
  }
  return max;
}

export function matNormFrobenius(A: number[][]): number {
  let sum = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < A[i].length; j++) {
      sum += A[i][j] * A[i][j];
    }
  }
  return Math.sqrt(sum);
}

export function matNormInf(A: number[][]): number {
  let maxRowSum = 0;
  for (let i = 0; i < A.length; i++) {
    let rowSum = 0;
    for (let j = 0; j < A[i].length; j++) {
      rowSum += Math.abs(A[i][j]);
    }
    if (rowSum > maxRowSum) maxRowSum = rowSum;
  }
  return maxRowSum;
}

export function matVecMul(A: number[][], x: number[]): number[] {
  const m = A.length;
  const n = A[0]?.length || 0;
  const result: number[] = new Array(m).fill(0);
  for (let i = 0; i < m; i++) {
    let sum = 0;
    for (let j = 0; j < n; j++) {
      sum += A[i][j] * (x[j] || 0);
    }
    result[i] = sum;
  }
  return result;
}

export function vecSub(a: number[], b: number[]): number[] {
  return a.map((val, i) => val - (b[i] || 0));
}

export function cloneMatrix(A: number[][]): number[][] {
  return A.map(row => [...row]);
}

export function computeResidualsAndErrors(
  originalA: number[][],
  originalB: number[],
  x: number[] | null,
  isLeastSquares: boolean = false
): {
  residual: number[];
  residualNorm: number;
  relativeResidual: number;
  backwardError: number;
} {
  if (!x) {
    return {
      residual: [...originalB],
      residualNorm: vecNorm2(originalB),
      relativeResidual: 1.0,
      backwardError: 1.0
    };
  }

  const Ax = matVecMul(originalA, x);
  const residual = vecSub(originalB, Ax);
  const residualNorm = vecNorm2(residual);
  const normB = vecNorm2(originalB);
  const relativeResidual = normB > 1e-15 ? residualNorm / normB : residualNorm;

  const normA_F = matNormFrobenius(originalA);
  const normX_2 = vecNorm2(x);
  const denom = normA_F * normX_2 + normB;
  const backwardError = denom > 1e-15 ? residualNorm / denom : residualNorm;

  return {
    residual,
    residualNorm,
    relativeResidual,
    backwardError
  };
}

// ==========================================
// 1. GAUSSIAN ELIMINATION WITH PARTIAL PIVOTING
// ==========================================

export function solveGaussianElimination(
  A: number[][],
  b: number[],
  options: DirectSolverOptions = {}
): DirectSolverResult {
  const startTime = performance.now();
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;
  const tol = options.pivotTolerance ?? DEFAULT_PIVOT_TOL;
  const trackSteps = options.trackSteps !== false && m <= 16; // Record steps for reasonably sized matrices

  const warnings: string[] = [];
  const diagnostics: string[] = [];
  const eliminationSteps: EliminationStep[] = [];
  let flops = 0;

  // Validation
  if (m === 0 || n === 0 || b.length !== m) {
    return {
      method: 'gaussian_elimination',
      methodName: 'Gaussian Elimination with Partial Pivoting',
      status: 'incompatible_dimensions',
      statusMessage: `Dimension mismatch: A is ${m}×${n}, vector b is length ${b.length}.`,
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: 0,
      warnings: ['Incompatible system dimensions.'],
      diagnostics: ['Cannot execute Gaussian elimination on inconsistent dimensions.'],
      isLeastSquares: false
    };
  }

  if (m < n) {
    return {
      method: 'gaussian_elimination',
      methodName: 'Gaussian Elimination with Partial Pivoting',
      status: 'underdetermined',
      statusMessage: `System is underdetermined (${m} equations < ${n} variables). Infinitely many solutions exist.`,
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: 0,
      warnings: ['Underdetermined system cannot be uniquely solved by Gaussian Elimination.'],
      diagnostics: ['Requires minimum-norm or pseudo-inverse solver.'],
      isLeastSquares: false
    };
  }

  // Deep clone
  const augA: number[][] = cloneMatrix(A);
  const augB: number[] = [...b];

  let minPivot = Infinity;
  let maxPivot = 0;
  let numSwaps = 0;

  // Forward Elimination
  for (let k = 0; k < n; k++) {
    // 1. Partial Pivot Selection: find maximum absolute entry in column k at or below row k
    let maxVal = Math.abs(augA[k][k]);
    let maxRow = k;

    for (let i = k + 1; i < m; i++) {
      const val = Math.abs(augA[i][k]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = i;
      }
    }

    // Singular or rank-deficient check
    if (maxVal < tol) {
      warnings.push(`Pivot in column ${k + 1} is zero or below tolerance (${maxVal.toExponential(2)} < ${tol}). Matrix is singular.`);
      return {
        method: 'gaussian_elimination',
        methodName: 'Gaussian Elimination with Partial Pivoting',
        status: 'singular',
        statusMessage: `Matrix is singular. Zero pivot detected at elimination step ${k + 1} (|pivot| = ${maxVal.toExponential(2)}).`,
        solution: null,
        residual: [...b],
        residualNorm: vecNorm2(b),
        relativeResidual: 1.0,
        backwardError: 1.0,
        runtimeMs: performance.now() - startTime,
        flops,
        warnings,
        diagnostics: [
          `Elimination halted at pivot index k=${k + 1}.`,
          `Rank deficient or linearly dependent equations present.`
        ],
        isLeastSquares: false,
        eliminationSteps
      };
    }

    if (maxVal < minPivot) minPivot = maxVal;
    if (maxVal > maxPivot) maxPivot = maxVal;

    let swappedWithRow: number | undefined = undefined;

    // 2. Row Swap if necessary
    if (maxRow !== k) {
      const tempRow = augA[k];
      augA[k] = augA[maxRow];
      augA[maxRow] = tempRow;

      const tempB = augB[k];
      augB[k] = augB[maxRow];
      augB[maxRow] = tempB;

      numSwaps++;
      swappedWithRow = maxRow;
    }

    const pivot = augA[k][k];
    const stepMultipliers: { row: number; factor: number }[] = [];

    // 3. Row Elimination below pivot
    for (let i = k + 1; i < m; i++) {
      const factor = augA[i][k] / pivot;
      flops += 1;
      stepMultipliers.push({ row: i, factor });

      augA[i][k] = 0; // Explicit zero

      for (let j = k + 1; j < n; j++) {
        augA[i][j] -= factor * augA[k][j];
        flops += 2;
      }

      augB[i] -= factor * augB[k];
      flops += 2;
    }

    // Step record
    if (trackSteps) {
      eliminationSteps.push({
        stepNumber: k + 1,
        pivotRow: k,
        targetCol: k,
        pivotValue: pivot,
        swappedWithRow,
        description: swappedWithRow !== undefined
          ? `Swapped Row ${k + 1} with Row ${swappedWithRow + 1} (pivot = ${pivot.toFixed(4)}), then eliminated entries below.`
          : `Pivot = ${pivot.toFixed(4)}. Eliminated entries in column ${k + 1} below Row ${k + 1}.`,
        multipliers: stepMultipliers,
        matrixState: cloneMatrix(augA),
        vectorState: [...augB]
      });
    }
  }

  // Overdetermined compatibility check if m > n
  if (m > n) {
    // Check if remaining rows are consistent (0 == 0)
    for (let i = n; i < m; i++) {
      if (Math.abs(augB[i]) > 1e-4) {
        warnings.push(`Overdetermined system (${m}×${n}) has non-zero residue ${augB[i].toFixed(4)} in row ${i + 1}. Exact solution does not exist; QR Least Squares recommended.`);
      }
    }
  }

  // 4. Back Substitution for the upper triangular system U x = b_elim (n x n)
  const x: number[] = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += augA[i][j] * x[j];
      flops += 2;
    }

    const diag = augA[i][i];
    if (Math.abs(diag) < tol) {
      warnings.push(`Diagonal element in back-substitution is near zero (${diag.toExponential(2)}).`);
    }

    x[i] = (augB[i] - sum) / diag;
    flops += 2;
  }

  // Diagnostics & Near-singularity check
  const pivotRatio = maxPivot > 0 ? minPivot / maxPivot : 0;
  if (pivotRatio < 1e-12) {
    warnings.push(`Small pivot ratio detected (${pivotRatio.toExponential(2)}). System is near-singular or ill-conditioned.`);
  }

  diagnostics.push(`Forward elimination completed with ${numSwaps} row swap(s).`);
  diagnostics.push(`Minimum pivot magnitude: ${minPivot.toExponential(3)}, Maximum pivot magnitude: ${maxPivot.toExponential(3)}.`);
  diagnostics.push(`Back-substitution yielded unique vector x in R^${n}.`);

  const { residual, residualNorm, relativeResidual, backwardError } = computeResidualsAndErrors(A, b, x);

  const status: DirectSolverStatus = pivotRatio < 1e-12 && relativeResidual > 1e-4 ? 'near_singular' : 'success';
  const runtimeMs = performance.now() - startTime;

  return {
    method: 'gaussian_elimination',
    methodName: 'Gaussian Elimination with Partial Pivoting',
    status,
    statusMessage: status === 'success' 
      ? `Exact solution computed successfully in ${runtimeMs.toFixed(2)} ms.`
      : `Computed solution with near-singular warning (relative residual: ${relativeResidual.toExponential(2)}).`,
    solution: x,
    residual,
    residualNorm,
    relativeResidual,
    backwardError,
    runtimeMs,
    flops,
    warnings,
    diagnostics,
    isLeastSquares: false,
    eliminationSteps
  };
}

// ==========================================
// 2. LU DECOMPOSITION WITH PIVOTING (PA = LU)
// ==========================================

export function decomposeLU(
  A: number[][],
  options: DirectSolverOptions = {}
): {
  success: boolean;
  L: number[][];
  U: number[][];
  P: number[][];
  pivotIndices: number[];
  numSwaps: number;
  detA: number;
  errorMessage?: string;
  flops: number;
} {
  const n = A.length;
  const tol = options.pivotTolerance ?? DEFAULT_PIVOT_TOL;

  if (n === 0 || A[0].length !== n) {
    return {
      success: false,
      L: [],
      U: [],
      P: [],
      pivotIndices: [],
      numSwaps: 0,
      detA: 0,
      errorMessage: 'LU Factorization requires a square matrix (m = n).',
      flops: 0
    };
  }

  // Initialize U as clone of A, L as Identity, P as Identity
  const U: number[][] = cloneMatrix(A);
  const L: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array(n).fill(0);
    row[i] = 1;
    return row;
  });

  const pivotIndices: number[] = Array.from({ length: n }, (_, i) => i);
  let numSwaps = 0;
  let detA = 1.0;
  let flops = 0;

  for (let k = 0; k < n; k++) {
    // 1. Find pivot in column k
    let maxVal = Math.abs(U[k][k]);
    let maxRow = k;

    for (let i = k + 1; i < n; i++) {
      const val = Math.abs(U[i][k]);
      if (val > maxVal) {
        maxVal = val;
        maxRow = i;
      }
    }

    if (maxVal < tol) {
      return {
        success: false,
        L,
        U,
        P: buildPermutationMatrix(pivotIndices),
        pivotIndices,
        numSwaps,
        detA: 0,
        errorMessage: `Matrix is singular. Zero pivot encountered at step ${k + 1} (|pivot| = ${maxVal.toExponential(2)}).`,
        flops
      };
    }

    // 2. Row Swap in U and L (up to column k-1) and permutation vector
    if (maxRow !== k) {
      // Swap rows in U
      const tempU = U[k];
      U[k] = U[maxRow];
      U[maxRow] = tempU;

      // Swap rows in L (only columns 0 to k-1)
      for (let j = 0; j < k; j++) {
        const tempL = L[k][j];
        L[k][j] = L[maxRow][j];
        L[maxRow][j] = tempL;
      }

      // Swap permutation indices
      const tempP = pivotIndices[k];
      pivotIndices[k] = pivotIndices[maxRow];
      pivotIndices[maxRow] = tempP;

      numSwaps++;
      detA = -detA;
    }

    const pivot = U[k][k];
    detA *= pivot;

    // 3. Compute multipliers and eliminate
    for (let i = k + 1; i < n; i++) {
      const factor = U[i][k] / pivot;
      flops += 1;
      L[i][k] = factor;
      U[i][k] = 0;

      for (let j = k + 1; j < n; j++) {
        U[i][j] -= factor * U[k][j];
        flops += 2;
      }
    }
  }

  const P = buildPermutationMatrix(pivotIndices);

  return {
    success: true,
    L,
    U,
    P,
    pivotIndices,
    numSwaps,
    detA,
    flops
  };
}

export function buildPermutationMatrix(pivotIndices: number[]): number[][] {
  const n = pivotIndices.length;
  const P: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    P[i][pivotIndices[i]] = 1;
  }
  return P;
}

/**
 * Solves Ly = Pb (forward) and Ux = y (back) given precomputed LU factorization.
 */
export function solveLUWithRHS(
  luData: LUSolutionData,
  b: number[]
): {
  x: number[];
  y: number[];
  forwardSteps: { step: number; eq: string; yVal: number }[];
  backwardSteps: { step: number; eq: string; xVal: number }[];
  flops: number;
} {
  const { L, U, pivotIndices } = luData;
  const n = L.length;
  let flops = 0;

  // 1. Permute b according to P: Pb
  const Pb: number[] = new Array(n);
  for (let i = 0; i < n; i++) {
    Pb[i] = b[pivotIndices[i]];
  }

  // 2. Forward Substitution: L y = Pb
  const y: number[] = new Array(n).fill(0);
  const forwardSteps: { step: number; eq: string; yVal: number }[] = [];

  for (let i = 0; i < n; i++) {
    let sum = 0;
    for (let j = 0; j < i; j++) {
      sum += L[i][j] * y[j];
      flops += 2;
    }
    y[i] = Pb[i] - sum; // Since L_ii = 1
    flops += 1;

    forwardSteps.push({
      step: i + 1,
      eq: `y_${i + 1} = ${(Pb[i]).toFixed(2)} - Σ(L_${i + 1},j · y_j) = ${y[i].toFixed(4)}`,
      yVal: y[i]
    });
  }

  // 3. Back Substitution: U x = y
  const x: number[] = new Array(n).fill(0);
  const backwardSteps: { step: number; eq: string; xVal: number }[] = [];

  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += U[i][j] * x[j];
      flops += 2;
    }
    const diag = U[i][i];
    x[i] = (y[i] - sum) / diag;
    flops += 2;

    backwardSteps.push({
      step: n - i,
      eq: `x_${i + 1} = (${y[i].toFixed(4)} - Σ(U_${i + 1},j · x_j)) / ${diag.toFixed(4)} = ${x[i].toFixed(4)}`,
      xVal: x[i]
    });
  }

  return { x, y, forwardSteps, backwardSteps, flops };
}

export function solveLU(
  A: number[][],
  b: number[],
  options: DirectSolverOptions = {}
): DirectSolverResult {
  const startTime = performance.now();
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;

  const warnings: string[] = [];
  const diagnostics: string[] = [];

  if (m !== n || b.length !== n) {
    return {
      method: 'lu_decomposition',
      methodName: 'LU Decomposition with Partial Pivoting (PA = LU)',
      status: 'incompatible_dimensions',
      statusMessage: `LU decomposition requires a square system (received ${m}×${n} matrix with vector b length ${b.length}).`,
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: 0,
      warnings: ['LU solver is strictly for square systems. Use QR for rectangular/least-squares systems.'],
      diagnostics: ['Incompatible matrix dimensions for LU.'],
      isLeastSquares: false
    };
  }

  const decomp = decomposeLU(A, options);
  let totalFlops = decomp.flops;

  if (!decomp.success) {
    warnings.push(decomp.errorMessage || 'Singular matrix in LU factorization.');
    return {
      method: 'lu_decomposition',
      methodName: 'LU Decomposition with Partial Pivoting (PA = LU)',
      status: 'singular',
      statusMessage: decomp.errorMessage || 'Matrix is singular. Cannot factor into PA = LU.',
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: totalFlops,
      warnings,
      diagnostics: ['LU factorization aborted due to zero pivot.'],
      isLeastSquares: false
    };
  }

  const luData: LUSolutionData = {
    L: decomp.L,
    U: decomp.U,
    P: decomp.P,
    pivotIndices: decomp.pivotIndices,
    numSwaps: decomp.numSwaps,
    detA: decomp.detA
  };

  const { x, forwardSteps, backwardSteps, flops: solveFlops } = solveLUWithRHS(luData, b);
  totalFlops += solveFlops;
  luData.forwardSteps = forwardSteps;
  luData.backwardSteps = backwardSteps;

  diagnostics.push(`Factorization PA = LU computed (${decomp.numSwaps} row permutations).`);
  diagnostics.push(`Determinant det(A) = ${Math.abs(decomp.detA) < 1e-4 ? decomp.detA.toExponential(3) : decomp.detA.toFixed(4)}.`);
  diagnostics.push(`Forward substitution L y = P b completed.`);
  diagnostics.push(`Back substitution U x = y completed.`);
  diagnostics.push(`Supports O(n²) repeated solves for subsequent RHS vectors.`);

  const { residual, residualNorm, relativeResidual, backwardError } = computeResidualsAndErrors(A, b, x);
  const runtimeMs = performance.now() - startTime;

  return {
    method: 'lu_decomposition',
    methodName: 'LU Decomposition with Partial Pivoting (PA = LU)',
    status: 'success',
    statusMessage: `PA = LU factorization & two-stage solve completed in ${runtimeMs.toFixed(2)} ms.`,
    solution: x,
    residual,
    residualNorm,
    relativeResidual,
    backwardError,
    runtimeMs,
    flops: totalFlops,
    warnings,
    diagnostics,
    isLeastSquares: false,
    luData
  };
}

// ==========================================
// 3. HOUSEHOLDER QR FACTORIZATION & LEAST SQUARES
// ==========================================

export function solveHouseholderQR(
  A: number[][],
  b: number[],
  options: DirectSolverOptions = {}
): DirectSolverResult {
  const startTime = performance.now();
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;
  const tol = options.pivotTolerance ?? DEFAULT_PIVOT_TOL;

  const warnings: string[] = [];
  const diagnostics: string[] = [];
  let flops = 0;

  if (m === 0 || n === 0 || b.length !== m) {
    return {
      method: 'qr_householder',
      methodName: 'Householder QR Factorization & Solver',
      status: 'incompatible_dimensions',
      statusMessage: `Dimension mismatch: A is ${m}×${n}, vector b is length ${b.length}.`,
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: 0,
      warnings: ['Incompatible system dimensions.'],
      diagnostics: ['Cannot execute Householder QR.'],
      isLeastSquares: false
    };
  }

  if (m < n) {
    return {
      method: 'qr_householder',
      methodName: 'Householder QR Factorization & Solver',
      status: 'underdetermined',
      statusMessage: `Matrix is fat/underdetermined (${m} equations < ${n} variables).`,
      solution: null,
      residual: [...b],
      residualNorm: vecNorm2(b),
      relativeResidual: 1.0,
      backwardError: 1.0,
      runtimeMs: performance.now() - startTime,
      flops: 0,
      warnings: ['Underdetermined systems require minimum-norm LQ decomposition.'],
      diagnostics: ['Cannot solve underdetermined system directly via standard QR.'],
      isLeastSquares: false
    };
  }

  const isLeastSquares = m > n;
  const R: number[][] = cloneMatrix(A);
  
  // Explicitly accumulate Q (m x m) starting as Identity matrix
  const Q: number[][] = Array.from({ length: m }, (_, i) => {
    const row = new Array(m).fill(0);
    row[i] = 1;
    return row;
  });

  const pLimit = Math.min(m - 1, n);

  // Householder reflections
  for (let k = 0; k < pLimit; k++) {
    // Extract column vector from row k to m-1
    const pLen = m - k;
    let normSq = 0;
    for (let i = k; i < m; i++) {
      normSq += R[i][k] * R[i][k];
      flops += 2;
    }
    const sigma = Math.sqrt(normSq);

    if (sigma < tol) {
      // Column is effectively zero
      continue;
    }

    // Alpha with sign to avoid catastrophic cancellation: alpha = -sgn(x_0) * ||x||
    const x0 = R[k][k];
    const sgn = x0 >= 0 ? 1 : -1;
    const alpha = -sgn * sigma;

    // Vector v = x - alpha * e_1
    const v: number[] = new Array(pLen);
    v[0] = x0 - alpha;
    for (let i = 1; i < pLen; i++) {
      v[i] = R[k + i][k];
    }

    // beta = 2 / (v^T v)
    let vNormSq = 0;
    for (let i = 0; i < pLen; i++) {
      vNormSq += v[i] * v[i];
      flops += 2;
    }

    if (vNormSq < 1e-15) continue;
    const beta = 2.0 / vNormSq;
    flops += 2;

    // Apply reflector H_k = I - beta * v * v^T to R submatrix (columns k through n-1)
    for (let j = k; j < n; j++) {
      let dot = 0;
      for (let i = 0; i < pLen; i++) {
        dot += v[i] * R[k + i][j];
        flops += 2;
      }
      const scalar = beta * dot;
      flops += 1;
      for (let i = 0; i < pLen; i++) {
        R[k + i][j] -= scalar * v[i];
        flops += 2;
      }
    }

    // Apply reflector H_k to Q from the right: Q = Q * H_k
    for (let j = 0; j < m; j++) {
      let dot = 0;
      for (let i = 0; i < pLen; i++) {
        dot += v[i] * Q[j][k + i];
        flops += 2;
      }
      const scalar = beta * dot;
      flops += 1;
      for (let i = 0; i < pLen; i++) {
        Q[j][k + i] -= scalar * v[i];
        flops += 2;
      }
    }

    // Force exact zeroes below diagonal in column k of R
    R[k][k] = alpha;
    for (let i = k + 1; i < m; i++) {
      R[i][k] = 0;
    }
  }

  // Check orthogonality: ||Q^T Q - I||_inf
  let orthogonalityError = 0;
  for (let i = 0; i < m; i++) {
    let rowErr = 0;
    for (let j = 0; j < m; j++) {
      let dot = 0;
      for (let k = 0; k < m; k++) {
        dot += Q[k][i] * Q[k][j]; // Q^T * Q
      }
      const expected = i === j ? 1 : 0;
      rowErr += Math.abs(dot - expected);
    }
    if (rowErr > orthogonalityError) orthogonalityError = rowErr;
  }

  // Compute c = Q^T * b (m x 1)
  const c: number[] = new Array(m).fill(0);
  for (let i = 0; i < m; i++) {
    let sum = 0;
    for (let j = 0; j < m; j++) {
      sum += Q[j][i] * b[j]; // Q^T_ij = Q_ji
      flops += 2;
    }
    c[i] = sum;
  }

  // Check rank condition along diagonal of R (first n entries)
  for (let i = 0; i < n; i++) {
    if (Math.abs(R[i][i]) < tol) {
      warnings.push(`Diagonal entry R[${i + 1}][${i + 1}] is near zero (${R[i][i].toExponential(2)}). Matrix is rank-deficient.`);
    }
  }

  // Back substitution to solve upper triangular R_1 x = c_1 (n x n)
  const x: number[] = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = 0;
    for (let j = i + 1; j < n; j++) {
      sum += R[i][j] * x[j];
      flops += 2;
    }
    const diag = R[i][i];
    if (Math.abs(diag) < tol) {
      warnings.push(`Zero pivot in R back-substitution at row ${i + 1}.`);
    }
    x[i] = (c[i] - sum) / (Math.abs(diag) < tol ? 1e-15 : diag);
    flops += 2;
  }

  // Least squares residual norm calculation: ||c_2||_2 (from row n to m-1)
  let leastSquaresResidualNorm: number | undefined = undefined;
  if (isLeastSquares) {
    let c2NormSq = 0;
    for (let i = n; i < m; i++) {
      c2NormSq += c[i] * c[i];
    }
    leastSquaresResidualNorm = Math.sqrt(c2NormSq);
  }

  const { residual, residualNorm, relativeResidual, backwardError } = computeResidualsAndErrors(A, b, x, isLeastSquares);

  const qrData: QRSolutionData = {
    Q,
    R,
    isOrthogonal: orthogonalityError < 1e-7,
    orthogonalityError,
    cVector: c,
    leastSquaresResidualNorm
  };

  if (isLeastSquares) {
    diagnostics.push(`Overdetermined system (${m} equations > ${n} unknowns): Solved via Least-Squares min ||b - Ax||_2.`);
    diagnostics.push(`Theoretical minimal residual norm ||c_2||_2 = ${leastSquaresResidualNorm?.toFixed(4)}.`);
  } else {
    diagnostics.push(`Square system (${m}×${n}): Solved via orthogonal transformation Q^T A x = Q^T b.`);
  }
  diagnostics.push(`Orthogonality check ||Q^T Q - I||_inf = ${orthogonalityError.toExponential(3)}.`);
  diagnostics.push(`Upper triangular back substitution completed on R matrix.`);

  const runtimeMs = performance.now() - startTime;

  return {
    method: 'qr_householder',
    methodName: 'Householder QR Factorization & Solver',
    status: 'success',
    statusMessage: isLeastSquares 
      ? `Least-Squares solution computed in ${runtimeMs.toFixed(2)} ms (Residual norm: ${residualNorm.toFixed(4)}).`
      : `Orthogonal QR solution computed in ${runtimeMs.toFixed(2)} ms.`,
    solution: x,
    residual,
    residualNorm,
    relativeResidual,
    backwardError,
    runtimeMs,
    flops,
    warnings,
    diagnostics,
    isLeastSquares,
    leastSquaresResidualNorm,
    qrData
  };
}

// ==========================================
// Unified Solver Dispatcher
// ==========================================

export function solveLinearSystem(
  method: DirectSolverMethod,
  A: number[][],
  b: number[],
  options?: DirectSolverOptions
): DirectSolverResult {
  switch (method) {
    case 'gaussian_elimination':
      return solveGaussianElimination(A, b, options);
    case 'lu_decomposition':
      return solveLU(A, b, options);
    case 'qr_householder':
      return solveHouseholderQR(A, b, options);
    default:
      throw new Error(`Unknown solver method: ${method}`);
  }
}
