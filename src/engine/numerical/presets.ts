import { LinearSystem } from '../../types/numerical';

export interface MatrixPreset {
  id: string;
  name: string;
  category: 'Hospital Equilibrium' | 'Classical Numerical' | 'Sparse & Large' | 'Pathological & Ill-Conditioned';
  description: string;
  A: number[][];
  b: number[];
  xVariables?: string[];
  rowNames?: string[];
}

export const MATRIX_PRESETS: MatrixPreset[] = [
  {
    id: 'hospital-equilibrium-4x4',
    name: 'Hospital Resource Equilibrium (4×4)',
    category: 'Hospital Equilibrium',
    description: 'Balanced 4-department hospital system modeling Doctors, Nurses, Inpatient Beds, and Operating Theaters.',
    A: [
      [3.0, 1.5, 4.0, 2.0],
      [1.0, 4.5, 1.0, 3.5],
      [2.5, 1.0, 5.0, 1.0],
      [1.5, 2.0, 1.0, 4.0]
    ],
    b: [180, 220, 260, 190],
    xVariables: ['Emergency (x₁)', 'ICU (x₂)', 'General Surgery (x₃)', 'Cardiology (x₄)'],
    rowNames: ['Senior Physicians', 'Specialist Nurses', 'Inpatient Beds', 'Operating Theaters']
  },
  {
    id: 'strictly-diagonally-dominant-4x4',
    name: 'Strictly Diagonally Dominant (4×4)',
    category: 'Classical Numerical',
    description: 'Guarantees unconditional convergence for Jacobi and Gauss-Seidel iterative methods (|A_ii| > sum |A_ij|).',
    A: [
      [10.0, -1.0,  2.0,  0.0],
      [-1.0, 11.0, -1.0,  3.0],
      [ 2.0, -1.0, 10.0, -1.0],
      [ 0.0,  3.0, -1.0,  8.0]
    ],
    b: [6, 25, -11, 15],
    xVariables: ['x₁', 'x₂', 'x₃', 'x₄'],
    rowNames: ['Eq 1', 'Eq 2', 'Eq 3', 'Eq 4']
  },
  {
    id: 'symmetric-positive-definite-4x4',
    name: 'Symmetric Positive Definite (4×4)',
    category: 'Classical Numerical',
    description: 'Symmetric matrix with all positive eigenvalues (A = Aᵀ, xᵀAx > 0). Ideal for Cholesky and Conjugate Gradient.',
    A: [
      [ 4.0, -1.0,  0.0,  1.0],
      [-1.0,  4.0, -1.0,  0.0],
      [ 0.0, -1.0,  4.0, -1.0],
      [ 1.0,  0.0, -1.0,  4.0]
    ],
    b: [4, 2, 2, 4],
    xVariables: ['x₁', 'x₂', 'x₃', 'x₄'],
    rowNames: ['Node 1', 'Node 2', 'Node 3', 'Node 4']
  },
  {
    id: 'tridiagonal-diffusion-6x6',
    name: 'Tridiagonal 1D Diffusion (6×6)',
    category: 'Classical Numerical',
    description: 'Finite difference discretization matrix of 1D boundary value diffusion with strong tridiagonal structure.',
    A: [
      [ 2.0, -1.0,  0.0,  0.0,  0.0,  0.0],
      [-1.0,  2.0, -1.0,  0.0,  0.0,  0.0],
      [ 0.0, -1.0,  2.0, -1.0,  0.0,  0.0],
      [ 0.0,  0.0, -1.0,  2.0, -1.0,  0.0],
      [ 0.0,  0.0,  0.0, -1.0,  2.0, -1.0],
      [ 0.0,  0.0,  0.0,  0.0, -1.0,  2.0]
    ],
    b: [1, 2, 3, 4, 5, 6],
    xVariables: ['u₁', 'u₂', 'u₃', 'u₄', 'u₅', 'u₆'],
    rowNames: ['Grid Point 1', 'Grid Point 2', 'Grid Point 3', 'Grid Point 4', 'Grid Point 5', 'Grid Point 6']
  },
  {
    id: 'hilbert-ill-conditioned-4x4',
    name: 'Hilbert Matrix (4×4 Ill-Conditioned)',
    category: 'Pathological & Ill-Conditioned',
    description: 'Classic notoriously ill-conditioned matrix: H_ij = 1 / (i + j - 1). Exhibits condition number κ > 10⁴.',
    A: [
      [1.0,     1/2,     1/3,     1/4],
      [1/2,     1/3,     1/4,     1/5],
      [1/3,     1/4,     1/5,     1/6],
      [1/4,     1/5,     1/6,     1/7]
    ],
    b: [2.0833, 1.2833, 0.9500, 0.7595],
    xVariables: ['x₁', 'x₂', 'x₃', 'x₄'],
    rowNames: ['Row 1', 'Row 2', 'Row 3', 'Row 4']
  },
  {
    id: 'singular-rank-deficient-3x3',
    name: 'Singular Rank-Deficient System (3×3)',
    category: 'Pathological & Ill-Conditioned',
    description: 'Linearly dependent matrix where Row 3 = Row 1 + Row 2. Determinant is exactly 0.',
    A: [
      [1.0, 2.0, 3.0],
      [2.0, 4.0, 1.0],
      [3.0, 6.0, 4.0]
    ],
    b: [6, 7, 13],
    xVariables: ['x₁', 'x₂', 'x₃'],
    rowNames: ['Eq 1', 'Eq 2', 'Eq 3 (Dep)']
  },
  {
    id: 'large-sparse-network-16x16',
    name: 'Large Sparse Hospital Network (16×16)',
    category: 'Sparse & Large',
    description: '16-node multi-ward interconnected network with high sparsity (over 80% zeros). Demonstrates Spy Plot.',
    ...generateSparseHospitalMatrix(16)
  }
];

function generateSparseHospitalMatrix(dim: number): { A: number[][]; b: number[]; xVariables: string[]; rowNames: string[] } {
  const A: number[][] = Array.from({ length: dim }, () => new Array(dim).fill(0));
  const b: number[] = new Array(dim).fill(0);
  const xVariables: string[] = [];
  const rowNames: string[] = [];

  for (let i = 0; i < dim; i++) {
    xVariables.push(`Dept_${i + 1}`);
    rowNames.push(`Ward_Bal_${i + 1}`);
    
    // Main diagonal
    A[i][i] = 4.0 + (i % 3);
    b[i] = 10 + (i * 3);

    // Banded neighbors
    if (i > 0) A[i][i - 1] = -1.0;
    if (i < dim - 1) A[i][i + 1] = -1.0;

    // Cross-link every 4th department
    if (i + 4 < dim) {
      A[i][i + 4] = -0.5;
      A[i + 4][i] = -0.5;
    }
  }

  return { A, b, xVariables, rowNames };
}

/**
 * Parses user-provided CSV or TSV string into matrix A and vector b.
 */
export function parseCSVMatrix(rawText: string): { A: number[][]; b: number[]; error?: string } {
  try {
    const lines = rawText.trim().split(/\r?\n/).filter(line => line.trim().length > 0);
    if (lines.length === 0) return { A: [], b: [], error: 'File is empty.' };

    const matrix: number[][] = [];
    const bVec: number[] = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const tokens = line.split(/[,\t;]/).map(t => t.trim()).filter(t => t.length > 0);
      
      const numbers = tokens.map(t => {
        const num = Number(t);
        if (isNaN(num)) throw new Error(`Invalid number "${t}" at row ${i + 1}`);
        return num;
      });

      if (numbers.length < 2) {
        throw new Error(`Row ${i + 1} has insufficient columns (minimum 2 numbers expected: [A_row | b]).`);
      }

      // Last number is considered b[i], preceding numbers are A[i]
      const bVal = numbers[numbers.length - 1];
      const aRow = numbers.slice(0, numbers.length - 1);

      matrix.push(aRow);
      bVec.push(bVal);
    }

    // Verify all rows have same length
    const n = matrix[0].length;
    for (let i = 1; i < matrix.length; i++) {
      if (matrix[i].length !== n) {
        return { A: [], b: [], error: `Inconsistent row dimension: Row 1 has ${n} columns, but Row ${i + 1} has ${matrix[i].length} columns.` };
      }
    }

    return { A: matrix, b: bVec };
  } catch (err: any) {
    return { A: [], b: [], error: err?.message || 'Failed to parse CSV matrix.' };
  }
}

/**
 * Parses user-provided JSON format { A: number[][], b: number[] }
 */
export function parseJSONMatrix(rawJson: string): { A: number[][]; b: number[]; error?: string } {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || !Array.isArray(parsed.A) || !Array.isArray(parsed.b)) {
      return { A: [], b: [], error: 'JSON must contain "A" (2D array of numbers) and "b" (1D array of numbers).' };
    }

    const A: number[][] = parsed.A;
    const b: number[] = parsed.b;

    if (A.length === 0) return { A: [], b: [], error: 'Matrix A is empty.' };
    if (A.length !== b.length) {
      return { A: [], b: [], error: `Dimension mismatch: Matrix A has ${A.length} rows, but vector b has length ${b.length}.` };
    }

    const n = A[0].length;
    for (let i = 0; i < A.length; i++) {
      if (!Array.isArray(A[i]) || A[i].length !== n) {
        return { A: [], b: [], error: `Row ${i + 1} in matrix A has invalid or inconsistent column count.` };
      }
      for (let j = 0; j < n; j++) {
        if (typeof A[i][j] !== 'number' || isNaN(A[i][j])) {
          return { A: [], b: [], error: `Element A[${i + 1}][${j + 1}] is not a valid number.` };
        }
      }
      if (typeof b[i] !== 'number' || isNaN(b[i])) {
        return { A: [], b: [], error: `Element b[${i + 1}] is not a valid number.` };
      }
    }

    return { A, b };
  } catch (err: any) {
    return { A: [], b: [], error: `JSON Parse error: ${err?.message || 'Invalid JSON syntax'}` };
  }
}
