import { MatrixProperties, ConditionQuality } from '../../types/numerical';

const EPSILON = 1e-10;

/**
 * Deep matrix property and conditioning analysis engine.
 * Computes exact algebraic and numerical properties without external solver dependencies.
 */
export function analyzeMatrix(A: number[][]): MatrixProperties {
  const m = A.length;
  const n = m > 0 ? A[0].length : 0;

  if (m === 0 || n === 0) {
    return {
      rows: 0,
      cols: 0,
      isSquare: false,
      rank: 0,
      isFullRank: false,
      isSingular: true,
      isNearSingular: false,
      conditionQuality: 'singular',
      sparsity: 100,
      nnz: 0,
      zeroRows: [],
      zeroCols: [],
      isSymmetric: false,
      isDiagonallyDominant: false,
      isStrictlyDiagonallyDominant: false,
      warnings: ['Matrix has empty dimensions (0x0).'],
      diagnostics: ['Cannot analyze empty matrix.']
    };
  }

  const isSquare = m === n;
  const warnings: string[] = [];
  const diagnostics: string[] = [];

  // 1. Sparsity & Zero Rows/Cols
  let nonZeroCount = 0;
  const zeroRows: number[] = [];
  const zeroCols: number[] = [];

  for (let i = 0; i < m; i++) {
    let rowAllZero = true;
    for (let j = 0; j < n; j++) {
      if (Math.abs(A[i][j]) > EPSILON) {
        nonZeroCount++;
        rowAllZero = false;
      }
    }
    if (rowAllZero) zeroRows.push(i);
  }

  for (let j = 0; j < n; j++) {
    let colAllZero = true;
    for (let i = 0; i < m; i++) {
      if (Math.abs(A[i][j]) > EPSILON) {
        colAllZero = false;
        break;
      }
    }
    if (colAllZero) zeroCols.push(j);
  }

  const totalElements = m * n;
  const sparsity = totalElements > 0 
    ? Number((((totalElements - nonZeroCount) / totalElements) * 100).toFixed(1))
    : 0;

  if (zeroRows.length > 0) {
    warnings.push(`Matrix contains ${zeroRows.length} all-zero row(s) [indices: ${zeroRows.join(', ')}], causing singularity.`);
  }
  if (zeroCols.length > 0) {
    warnings.push(`Matrix contains ${zeroCols.length} all-zero column(s) [indices: ${zeroCols.join(', ')}], meaning some variables have no effect.`);
  }

  // 2. Symmetry Check (only if square)
  let isSymmetric = isSquare;
  if (isSquare) {
    for (let i = 0; i < m; i++) {
      for (let j = i + 1; j < n; j++) {
        if (Math.abs(A[i][j] - A[j][i]) > 1e-7) {
          isSymmetric = false;
          break;
        }
      }
      if (!isSymmetric) break;
    }
  }

  // 3. Diagonal Dominance (only if square)
  let isDiagonallyDominant = isSquare && m > 0;
  let isStrictlyDiagonallyDominant = isSquare && m > 0;

  if (isSquare) {
    for (let i = 0; i < m; i++) {
      const diag = Math.abs(A[i][i]);
      let offDiagSum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) offDiagSum += Math.abs(A[i][j]);
      }

      if (diag < offDiagSum - EPSILON) {
        isDiagonallyDominant = false;
        isStrictlyDiagonallyDominant = false;
      } else if (diag <= offDiagSum + EPSILON) {
        isStrictlyDiagonallyDominant = false;
      }
    }
  }

  // 4. Rank and Determinant via Gaussian Elimination with Partial Pivoting
  const { rank, det, isSingular, minPivotRatio } = computeRankAndDeterminant(A);
  const isFullRank = rank === Math.min(m, n);

  if (isSingular) {
    warnings.push(isSquare ? 'Matrix is singular (det = 0 or rank < n). No unique solution exists.' : 'Matrix is rank-deficient.');
  }

  // 5. Condition Number Estimation (Infinity Norm: ||A||_inf * ||A^-1||_inf)
  let conditionNumberEst: number | undefined = undefined;
  let conditionQuality: ConditionQuality = 'well_conditioned';
  let isNearSingular = false;
  let nearSingularReason: string | undefined = undefined;

  if (!isSquare) {
    conditionQuality = 'non_square';
    diagnostics.push(`Rectangular system (${m} × ${n}). Suitable for least-squares or underdetermined analysis.`);
  } else if (isSingular) {
    conditionQuality = 'singular';
    conditionNumberEst = Infinity;
  } else {
    // Square non-singular: compute ||A||_inf and ||A^-1||_inf
    const normA = computeInfinityNorm(A);
    const invA = computeMatrixInverse(A);
    
    if (invA) {
      const normInvA = computeInfinityNorm(invA);
      conditionNumberEst = normA * normInvA;

      if (!Number.isFinite(conditionNumberEst) || conditionNumberEst > 1e12) {
        conditionQuality = 'ill_conditioned';
        isNearSingular = true;
        nearSingularReason = `Extremely high condition number (κ ≈ ${conditionNumberEst.toExponential(2)}). Severe loss of numerical precision is expected.`;
        warnings.push(nearSingularReason);
      } else if (conditionNumberEst > 1e6) {
        conditionQuality = 'ill_conditioned';
        isNearSingular = true;
        nearSingularReason = `High condition number (κ ≈ ${conditionNumberEst.toExponential(2)}). Matrix is ill-conditioned and sensitive to perturbations.`;
        warnings.push(nearSingularReason);
      } else if (conditionNumberEst > 1e3) {
        conditionQuality = 'moderate';
      } else {
        conditionQuality = 'well_conditioned';
      }
    } else {
      conditionQuality = 'singular';
      conditionNumberEst = Infinity;
    }
  }

  // Check pivot ratio warning
  if (minPivotRatio !== undefined && minPivotRatio < 1e-10 && !isSingular) {
    isNearSingular = true;
    if (!nearSingularReason) {
      nearSingularReason = `Very small elimination pivot detected (ratio: ${minPivotRatio.toExponential(2)}). Matrix is close to singular.`;
      warnings.push(nearSingularReason);
    }
  }

  // 6. Positive Definiteness Check (for symmetric square matrices)
  let isPositiveDefiniteEstimate: boolean | undefined = undefined;
  if (isSquare && isSymmetric && !isSingular) {
    isPositiveDefiniteEstimate = checkPositiveDefinite(A);
  }

  // Summary diagnostics
  diagnostics.push(`Dimensions: ${m} rows × ${n} columns.`);
  diagnostics.push(`Matrix Rank: ${rank} (Full Rank: ${isFullRank ? 'Yes' : 'No'}).`);
  diagnostics.push(`Sparsity: ${sparsity}% (${nonZeroCount} non-zero entries of ${totalElements}).`);
  
  if (isSquare) {
    diagnostics.push(`Symmetry: ${isSymmetric ? 'Symmetric (A = Aᵀ)' : 'Asymmetric'}.`);
    diagnostics.push(`Diagonal Dominance: ${isStrictlyDiagonallyDominant ? 'Strictly Diagonally Dominant' : isDiagonallyDominant ? 'Weakly Diagonally Dominant' : 'Not Diagonally Dominant'}.`);
    if (isPositiveDefiniteEstimate !== undefined) {
      diagnostics.push(`Definiteness: ${isPositiveDefiniteEstimate ? 'Symmetric Positive Definite (SPD)' : 'Indefinite or Non-Positive Definite'}.`);
    }
    if (det !== undefined) {
      diagnostics.push(`Determinant det(A): ${Math.abs(det) < 1e-4 ? det.toExponential(4) : det.toFixed(4)}.`);
    }
  }

  return {
    rows: m,
    cols: n,
    isSquare,
    rank,
    isFullRank,
    isSingular,
    isNearSingular,
    nearSingularReason,
    determinant: isSquare ? det : undefined,
    conditionNumberEst,
    conditionQuality,
    sparsity,
    nnz: nonZeroCount,
    zeroRows,
    zeroCols,
    isSymmetric,
    isDiagonallyDominant,
    isStrictlyDiagonallyDominant,
    isPositiveDefiniteEstimate,
    minPivotRatio,
    warnings,
    diagnostics
  };
}

/**
 * Computes matrix rank, determinant (for square), and minimum pivot ratio via Gaussian Elimination with Partial Pivoting.
 */
function computeRankAndDeterminant(matrix: number[][]): {
  rank: number;
  det: number;
  isSingular: boolean;
  minPivotRatio?: number;
} {
  const m = matrix.length;
  const n = matrix[0].length;
  
  // Deep clone
  const A: number[][] = matrix.map(row => [...row]);
  let det = 1.0;
  let rank = 0;
  let pivotRow = 0;
  let minPivot = Infinity;
  let maxPivot = 0;

  for (let col = 0; col < n && pivotRow < m; col++) {
    // Find pivot in current column
    let maxVal = 0;
    let maxIdx = pivotRow;

    for (let i = pivotRow; i < m; i++) {
      const val = Math.abs(A[i][col]);
      if (val > maxVal) {
        maxVal = val;
        maxIdx = i;
      }
    }

    if (maxVal < EPSILON) {
      // Column is effectively zero below pivotRow
      continue;
    }

    // Swap rows if needed
    if (maxIdx !== pivotRow) {
      const temp = A[pivotRow];
      A[pivotRow] = A[maxIdx];
      A[maxIdx] = temp;
      det = -det;
    }

    const pivot = A[pivotRow][col];
    det *= pivot;
    
    const absPivot = Math.abs(pivot);
    if (absPivot < minPivot) minPivot = absPivot;
    if (absPivot > maxPivot) maxPivot = absPivot;

    // Eliminate below
    for (let i = pivotRow + 1; i < m; i++) {
      const factor = A[i][col] / pivot;
      for (let j = col; j < n; j++) {
        A[i][j] -= factor * A[pivotRow][j];
      }
    }

    pivotRow++;
    rank++;
  }

  const isSquare = m === n;
  const isSingular = isSquare ? (rank < n || Math.abs(det) < EPSILON) : (rank < Math.min(m, n));

  if (!isSquare || rank < n) {
    det = 0;
  }

  const minPivotRatio = (maxPivot > 0 && minPivot < Infinity) ? (minPivot / maxPivot) : undefined;

  return {
    rank,
    det,
    isSingular,
    minPivotRatio
  };
}

/**
 * Infinity-norm of a matrix: maximum absolute row sum.
 */
function computeInfinityNorm(A: number[][]): number {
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

/**
 * Computes matrix inverse via Gauss-Jordan elimination with partial pivoting.
 */
export function computeMatrixInverse(matrix: number[][]): number[][] | null {
  const n = matrix.length;
  if (n === 0 || matrix[0].length !== n) return null;

  // Augmented matrix [A | I]
  const aug: number[][] = Array.from({ length: n }, (_, i) => {
    const row = new Array(2 * n).fill(0);
    for (let j = 0; j < n; j++) {
      row[j] = matrix[i][j];
    }
    row[n + i] = 1;
    return row;
  });

  for (let i = 0; i < n; i++) {
    // Find pivot
    let maxVal = Math.abs(aug[i][i]);
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(aug[k][i]) > maxVal) {
        maxVal = Math.abs(aug[k][i]);
        maxRow = k;
      }
    }

    if (maxVal < EPSILON) return null; // Singular

    // Swap
    if (maxRow !== i) {
      const temp = aug[i];
      aug[i] = aug[maxRow];
      aug[maxRow] = temp;
    }

    // Scale pivot row
    const pivot = aug[i][i];
    for (let j = 0; j < 2 * n; j++) {
      aug[i][j] /= pivot;
    }

    // Eliminate all other rows
    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = aug[k][i];
        if (Math.abs(factor) > EPSILON) {
          for (let j = 0; j < 2 * n; j++) {
            aug[k][j] -= factor * aug[i][j];
          }
        }
      }
    }
  }

  // Extract right half
  return aug.map(row => row.slice(n, 2 * n));
}

/**
 * Checks if a symmetric matrix is positive definite via Cholesky decomposition attempt (A = L L^T).
 */
function checkPositiveDefinite(A: number[][]): boolean {
  const n = A.length;
  const L: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = 0;
      for (let k = 0; k < j; k++) {
        sum += L[i][k] * L[j][k];
      }

      if (i === j) {
        const val = A[i][i] - sum;
        if (val <= EPSILON) return false; // Non-positive pivot -> not positive definite
        L[i][j] = Math.sqrt(val);
      } else {
        if (Math.abs(L[j][j]) < EPSILON) return false;
        L[i][j] = (A[i][j] - sum) / L[j][j];
      }
    }
  }

  return true;
}
