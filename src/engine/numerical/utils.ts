export function computeEuclideanNorm(v: number[]): number {
  let sum = 0;
  for (let i = 0; i < v.length; i++) {
    sum += v[i] * v[i];
  }
  return Math.sqrt(sum);
}

export function vectorSubtract(a: number[], b: number[]): number[] {
  const result = new Array(a.length);
  for (let i = 0; i < a.length; i++) {
    result[i] = a[i] - b[i];
  }
  return result;
}

export function matrixVectorMultiply(A: number[][], x: number[]): number[] {
  const result = new Array(A.length).fill(0);
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < A[0].length; j++) {
      result[i] += A[i][j] * x[j];
    }
  }
  return result;
}
