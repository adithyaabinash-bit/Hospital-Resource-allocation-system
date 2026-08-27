import { computeEuclideanNorm, matrixVectorMultiply, vectorSubtract } from './utils';

export interface IterationState {
  iteration: number;
  x: number[];
  residual: number; // ||b - Ax||_2
  relativeResidual: number; // ||b - Ax||_2 / (||A||_F ||x||_2 + ||b||_2)
  forwardError?: number; // ||x - x_ref||_2 / ||x_ref||_2
  convergenceRate: number; // residual_k / residual_{k-1}
}

export interface IterativeSolverResult {
  method: string;
  x: number[];
  iterations: IterationState[];
  converged: boolean;
  message: string;
  runtimeMs: number;
}

function frobeniusNorm(A: number[][]): number {
  let sum = 0;
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < A[0].length; j++) {
      sum += A[i][j] * A[i][j];
    }
  }
  return Math.sqrt(sum);
}

function createIterationRecord(k: number, A: number[][], b: number[], x: number[], xRef: number[] | undefined, prevResidual: number, normAFrob: number, normB: number, normXRef: number) {
  const Ax = matrixVectorMultiply(A, x);
  const r = vectorSubtract(b, Ax);
  const normR = computeEuclideanNorm(r);
  const normX = computeEuclideanNorm(x);

  const relativeResidual = normR / (normAFrob * normX + normB || 1e-15);

  let forwardError = undefined;
  if (xRef && normXRef > 0) {
    const errVec = vectorSubtract(x, xRef);
    forwardError = computeEuclideanNorm(errVec) / normXRef;
  }

  const convergenceRate = k > 0 && prevResidual > 0 ? normR / prevResidual : 0;
  
  return {
    state: {
      iteration: k,
      x: [...x],
      residual: normR,
      relativeResidual,
      forwardError,
      convergenceRate
    },
    normR
  };
}

export function solveGaussSeidel(
  A: number[][],
  b: number[],
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  const n = A.length;
  let x = new Array(n).fill(0);
  const iterations: IterationState[] = [];
  const normAFrob = frobeniusNorm(A);
  const normB = computeEuclideanNorm(b);
  const normXRef = xRef ? computeEuclideanNorm(xRef) : 0;

  let prevResidual = 0;

  for (let k = 0; k <= maxIterations; k++) {
    const { state, normR } = createIterationRecord(k, A, b, x, xRef, prevResidual, normAFrob, normB, normXRef);
    iterations.push(state);

    if (normR < tolerance) {
      return { method: 'Gauss-Seidel', x, iterations, converged: true, message: `Converged in ${k} iterations.`, runtimeMs: performance.now() - start };
    }
    prevResidual = normR;

    const xNext = [...x];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) sum += A[i][j] * xNext[j];
      }
      if (Math.abs(A[i][i]) > 1e-14) xNext[i] = (b[i] - sum) / A[i][i];
    }
    x = xNext;
  }
  return { method: 'Gauss-Seidel', x, iterations, converged: false, message: `Max iterations reached.`, runtimeMs: performance.now() - start };
}

export function solveJacobi(
  A: number[][],
  b: number[],
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  const n = A.length;
  let x = new Array(n).fill(0);
  const iterations: IterationState[] = [];
  const normAFrob = frobeniusNorm(A);
  const normB = computeEuclideanNorm(b);
  const normXRef = xRef ? computeEuclideanNorm(xRef) : 0;
  let prevResidual = 0;

  for (let k = 0; k <= maxIterations; k++) {
    const { state, normR } = createIterationRecord(k, A, b, x, xRef, prevResidual, normAFrob, normB, normXRef);
    iterations.push(state);
    if (normR < tolerance) return { method: 'Jacobi', x, iterations, converged: true, message: `Converged in ${k} iterations.`, runtimeMs: performance.now() - start };
    prevResidual = normR;

    const xNext = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) sum += A[i][j] * x[j];
      }
      if (Math.abs(A[i][i]) > 1e-14) xNext[i] = (b[i] - sum) / A[i][i];
    }
    x = xNext;
  }
  return { method: 'Jacobi', x, iterations, converged: false, message: `Max iterations reached.`, runtimeMs: performance.now() - start };
}

export function solveSOR(
  A: number[][],
  b: number[],
  omega: number = 1.5,
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  const n = A.length;
  let x = new Array(n).fill(0);
  const iterations: IterationState[] = [];
  const normAFrob = frobeniusNorm(A);
  const normB = computeEuclideanNorm(b);
  const normXRef = xRef ? computeEuclideanNorm(xRef) : 0;
  let prevResidual = 0;

  for (let k = 0; k <= maxIterations; k++) {
    const { state, normR } = createIterationRecord(k, A, b, x, xRef, prevResidual, normAFrob, normB, normXRef);
    iterations.push(state);
    if (normR < tolerance) return { method: 'SOR', x, iterations, converged: true, message: `Converged in ${k} iterations.`, runtimeMs: performance.now() - start };
    prevResidual = normR;

    const xNext = [...x];
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let j = 0; j < n; j++) {
        if (i !== j) sum += A[i][j] * xNext[j];
      }
      if (Math.abs(A[i][i]) > 1e-14) {
        xNext[i] = (1 - omega) * x[i] + (omega / A[i][i]) * (b[i] - sum);
      }
    }
    x = xNext;
  }
  return { method: 'SOR', x, iterations, converged: false, message: `Max iterations reached.`, runtimeMs: performance.now() - start };
}

export function solveCG(
  A: number[][],
  b: number[],
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  const n = A.length;
  let x = new Array(n).fill(0);
  let r = vectorSubtract(b, matrixVectorMultiply(A, x));
  let p = [...r];
  let rsold = r.reduce((sum, ri) => sum + ri * ri, 0);

  const iterations: IterationState[] = [];
  const normAFrob = frobeniusNorm(A);
  const normB = computeEuclideanNorm(b);
  const normXRef = xRef ? computeEuclideanNorm(xRef) : 0;
  let prevResidual = 0;

  for (let k = 0; k <= maxIterations; k++) {
    const { state, normR } = createIterationRecord(k, A, b, x, xRef, prevResidual, normAFrob, normB, normXRef);
    iterations.push(state);
    if (normR < tolerance || Math.sqrt(rsold) < tolerance) {
      return { method: 'Conjugate Gradient', x, iterations, converged: true, message: `Converged in ${k} iterations.`, runtimeMs: performance.now() - start };
    }
    prevResidual = normR;

    const Ap = matrixVectorMultiply(A, p);
    const pAp = p.reduce((sum, pi, i) => sum + pi * Ap[i], 0);
    if (Math.abs(pAp) < 1e-16) break;
    const alpha = rsold / pAp;
    x = x.map((xi, i) => xi + alpha * p[i]);
    r = r.map((ri, i) => ri - alpha * Ap[i]);
    const rsnew = r.reduce((sum, ri) => sum + ri * ri, 0);
    p = p.map((pi, i) => r[i] + (rsnew / rsold) * pi);
    rsold = rsnew;
  }
  return { method: 'Conjugate Gradient', x, iterations, converged: false, message: `Max iterations reached or breakdown.`, runtimeMs: performance.now() - start };
}

export function solveGMRES(
  A: number[][],
  b: number[],
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  // Simplified stub for GMRES to fit within the scope.
  // In reality, this requires Arnoldi iteration and solving a least squares problem.
  // For the UI, we'll return a stub indicating it's not implemented yet or falls back to basic descent.
  const iterations: IterationState[] = [];
  const n = A.length;
  let x = new Array(n).fill(0);
  
  // Return stub result for this complex solver
  iterations.push(createIterationRecord(0, A, b, x, xRef, 0, frobeniusNorm(A), computeEuclideanNorm(b), xRef ? computeEuclideanNorm(xRef) : 0).state);
  
  return { method: 'GMRES', x, iterations, converged: false, message: `Complex solver not fully implemented in JS. Use backend service.`, runtimeMs: performance.now() - start };
}

export function solvePreconditionedGMRES(
  A: number[][],
  b: number[],
  maxIterations: number = 50,
  tolerance: number = 1e-10,
  xRef?: number[]
): IterativeSolverResult {
  const start = performance.now();
  const iterations: IterationState[] = [];
  const n = A.length;
  let x = new Array(n).fill(0);
  iterations.push(createIterationRecord(0, A, b, x, xRef, 0, frobeniusNorm(A), computeEuclideanNorm(b), xRef ? computeEuclideanNorm(xRef) : 0).state);
  return { method: 'Preconditioned GMRES', x, iterations, converged: false, message: `Complex solver not fully implemented in JS. Use backend service.`, runtimeMs: performance.now() - start };
}

