// Batch processing Web Worker
import { runOptimization } from '../optimization/solver';
import { deriveLinearSystem } from './derivation';
import { analyzeMatrix } from './matrixAnalysis';
import { solveGaussianElimination, solveLU, solveHouseholderQR } from './directSolvers';
import { solveGaussSeidel, solveJacobi, solveCG, solveGMRES } from './iterativeSolvers';

self.onmessage = (e) => {
  const { runs, scenarioTemplate, sizes, solvers, matrixTypes } = e.data;
  
  const results = [];
  let completed = 0;
  const total = runs * sizes.length * solvers.length * matrixTypes.length;

  for (let r = 0; r < runs; r++) {
    for (const size of sizes) {
      for (const matrixType of matrixTypes) {
        
        // Generate pseudo-random matrix based on scenarioTemplate and size
        // We will mock this by just creating a random A and b, but scaling them
        const A = Array.from({length: size}, () => 
          Array.from({length: size}, () => {
            let val = Math.random() * 10;
            if (matrixType === 'diagonally_dominant') {
              return val;
            } else if (matrixType === 'ill_conditioned') {
              return val * (Math.random() < 0.1 ? 100 : 1);
            }
            return val;
          })
        );
        
        // Make strictly diagonally dominant if requested
        if (matrixType === 'diagonally_dominant') {
          for (let i = 0; i < size; i++) {
            let rowSum = 0;
            for (let j = 0; j < size; j++) {
              if (i !== j) rowSum += Math.abs(A[i][j]);
            }
            A[i][i] = rowSum + 1 + Math.random() * 5;
          }
        } else if (matrixType === 'symmetric_positive_definite') {
          // A = M * M^T + I
          const M = A;
          for (let i = 0; i < size; i++) {
            for (let j = 0; j < size; j++) {
              let dot = 0;
              for (let k = 0; k < size; k++) dot += M[i][k] * M[j][k];
              A[i][j] = dot + (i === j ? 1 : 0);
            }
          }
        }

        const b = Array.from({length: size}, () => Math.random() * 100);

        const analysis = analyzeMatrix(A);
        const cond = analysis.conditionNumberEst || Infinity;

        for (const solver of solvers) {
          const t0 = performance.now();
          let res: any = {};
          
          try {
            switch(solver) {
              case 'Gaussian': res = solveGaussianElimination(A, b); break;
              case 'LU': res = solveLU(A, b); break;
              case 'QR': res = solveHouseholderQR(A, b); break;
              case 'Jacobi': res = solveJacobi(A, b, 200, 1e-6); break;
              case 'Gauss-Seidel': res = solveGaussSeidel(A, b, 200, 1e-6); break;
              case 'CG': res = solveCG(A, b, 200, 1e-6); break;
              case 'GMRES': res = solveGMRES(A, b, 200, 1e-6); break;
            }
          } catch(err) {
            res = { status: 'failed', message: 'Error', residualNorm: Infinity, iterations: [] };
          }

          const runtime = performance.now() - t0;
          
          let iters = '—';
          if (res.iterations && res.iterations.length > 0) {
            iters = res.iterations[res.iterations.length - 1].iteration;
          }

          results.push({
            id: completed,
            seed: r,
            size,
            matrixType,
            solver,
            cond,
            runtime,
            residual: res.residualNorm || (res.iterations ? res.iterations[res.iterations.length - 1]?.residual : 0),
            iterations: iters
          });
          
          completed++;
          
          // Post progress
          if (completed % 5 === 0 || completed === total) {
            self.postMessage({ type: 'progress', completed, total });
          }
        }
      }
    }
  }

  self.postMessage({ type: 'done', results });
};
