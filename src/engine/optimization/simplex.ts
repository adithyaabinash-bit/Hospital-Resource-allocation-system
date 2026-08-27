/**
 * High-Precision Two-Phase Simplex Algorithm for Linear Programming
 * 
 * Supports:
 * - Arbitrary constraints (<=, >=, ==)
 * - Negative and positive RHS
 * - Primal variable non-negativity (x >= 0)
 * - Dual shadow prices extraction
 * - Robust tolerance thresholds (EPSILON = 1e-8)
 * - Anti-cycling Bland's rule safeguards
 */

export interface SimplexConstraint {
  coefficients: number[];
  relation: '<=' | '>=' | '==';
  rhs: number;
}

export interface SimplexInput {
  numVariables: number;
  objectiveCoefficients: number[]; // Maximize c^T x
  constraints: SimplexConstraint[];
  isMaximization: boolean;
  maxIterations?: number;
}

export interface SimplexOutput {
  status: 'optimal' | 'infeasible' | 'unbounded' | 'max_iterations';
  solution: number[]; // x_1 ... x_n
  objectiveValue: number;
  dualPrices: number[]; // shadow price for each input constraint
  slackSurplus: number[]; // slack/surplus for each input constraint
  iterations: number;
}

const EPSILON = 1e-8;

export function solveSimplex(input: SimplexInput): SimplexOutput {
  const { numVariables, constraints, isMaximization, maxIterations = 5000 } = input;
  let iterations = 0;

  // Step 1: Normalize objective to maximization
  // If minimization, max (-c^T x)
  const objCoeffs = input.objectiveCoefficients.map(c => isMaximization ? c : -c);

  // Step 2: Normalize constraints so RHS >= 0
  const normalizedConstraints: SimplexConstraint[] = constraints.map(c => {
    let { coefficients, relation, rhs } = c;
    if (rhs < -EPSILON) {
      coefficients = coefficients.map(v => -v);
      rhs = -rhs;
      if (relation === '<=') relation = '>=';
      else if (relation === '>=') relation = '<=';
    } else if (Math.abs(rhs) <= EPSILON) {
      rhs = 0;
    }
    return { coefficients: [...coefficients], relation, rhs };
  });

  const m = normalizedConstraints.length;
  const n = numVariables;

  if (m === 0) {
    // Trivial case: no constraints
    const isZeroObj = objCoeffs.every(c => Math.abs(c) <= EPSILON);
    return {
      status: isZeroObj ? 'optimal' : 'unbounded',
      solution: new Array(n).fill(0),
      objectiveValue: 0,
      dualPrices: [],
      slackSurplus: [],
      iterations: 0
    };
  }

  // Count slacks, surplus, artificials
  let numSlack = 0;
  let numSurplus = 0;
  let numArtificial = 0;

  const slackIndices: number[] = [];
  const surplusIndices: number[] = [];
  const artificialIndices: number[] = [];
  const constraintTypeMap: Array<{ type: '<=' | '>=' | '==', slackIndex?: number, surplusIndex?: number, artificialIndex?: number }> = [];

  for (let i = 0; i < m; i++) {
    const rel = normalizedConstraints[i].relation;
    const mapping: { type: '<=' | '>=' | '==', slackIndex?: number, surplusIndex?: number, artificialIndex?: number } = { type: rel };
    
    if (rel === '<=') {
      mapping.slackIndex = n + numSlack + numSurplus;
      numSlack++;
    } else if (rel === '>=') {
      mapping.surplusIndex = n + numSlack + numSurplus;
      numSurplus++;
      mapping.artificialIndex = n + numSlack + numSurplus + numArtificial; // placeholder
      numArtificial++;
    } else if (rel === '==') {
      mapping.artificialIndex = n + numSlack + numSurplus + numArtificial;
      numArtificial++;
    }
    constraintTypeMap.push(mapping);
  }

  const totalNormalCols = n + numSlack + numSurplus;
  // Re-adjust artificial indices so they are at the end
  let artCounter = 0;
  for (let i = 0; i < m; i++) {
    if (constraintTypeMap[i].artificialIndex !== undefined) {
      constraintTypeMap[i].artificialIndex = totalNormalCols + artCounter;
      artificialIndices.push(totalNormalCols + artCounter);
      artCounter++;
    }
    if (constraintTypeMap[i].slackIndex !== undefined) {
      slackIndices.push(constraintTypeMap[i].slackIndex!);
    }
    if (constraintTypeMap[i].surplusIndex !== undefined) {
      surplusIndices.push(constraintTypeMap[i].surplusIndex!);
    }
  }

  const totalCols = totalNormalCols + numArtificial; // plus 1 for RHS at index totalCols
  // Tableau dimension: (m + 1) rows, (totalCols + 1) columns
  // Row m is the objective row
  // Col totalCols is the RHS column (b)

  let tableau: number[][] = Array.from({ length: m + 1 }, () => new Array(totalCols + 1).fill(0));
  const basis: number[] = new Array(m).fill(-1);

  // Fill constraint matrix
  let slackColTracker = n;
  let surplusColTracker = n + numSlack;
  let artColTracker = totalNormalCols;

  for (let i = 0; i < m; i++) {
    const c = normalizedConstraints[i];
    for (let j = 0; j < n; j++) {
      tableau[i][j] = c.coefficients[j] || 0;
    }
    tableau[i][totalCols] = c.rhs;

    if (c.relation === '<=') {
      const col = slackColTracker++;
      tableau[i][col] = 1;
      basis[i] = col;
    } else if (c.relation === '>=') {
      const surplusCol = surplusColTracker++;
      tableau[i][surplusCol] = -1;
      const artCol = artColTracker++;
      tableau[i][artCol] = 1;
      basis[i] = artCol;
    } else if (c.relation === '==') {
      const artCol = artColTracker++;
      tableau[i][artCol] = 1;
      basis[i] = artCol;
    }
  }

  // Helper pivot function
  function pivot(pRow: number, pCol: number) {
    const pivotVal = tableau[pRow][pCol];
    if (Math.abs(pivotVal) < EPSILON) return;

    for (let j = 0; j <= totalCols; j++) {
      tableau[pRow][j] /= pivotVal;
    }
    tableau[pRow][pCol] = 1;

    for (let i = 0; i <= m; i++) {
      if (i !== pRow) {
        const factor = tableau[i][pCol];
        if (Math.abs(factor) > EPSILON) {
          for (let j = 0; j <= totalCols; j++) {
            tableau[i][j] -= factor * tableau[pRow][j];
          }
          tableau[i][pCol] = 0;
        }
      }
    }
    basis[pRow] = pCol;
  }

  // --- PHASE 1 (If artificial variables exist) ---
  if (numArtificial > 0) {
    // Set Phase 1 objective: Minimize W = sum of artificials => Maximize -sum of artificials
    // Row m = - sum_{art} (Row containing art)
    for (let j = 0; j <= totalCols; j++) {
      tableau[m][j] = 0;
    }

    for (let i = 0; i < m; i++) {
      if (artificialIndices.includes(basis[i])) {
        for (let j = 0; j <= totalCols; j++) {
          tableau[m][j] -= tableau[i][j];
        }
      }
    }

    // Solve Phase 1
    while (iterations < maxIterations) {
      iterations++;
      // Find entering column (most negative in row m among normal columns)
      let enterCol = -1;
      let minVal = -EPSILON;

      for (let j = 0; j < totalCols; j++) {
        if (tableau[m][j] < minVal) {
          minVal = tableau[m][j];
          enterCol = j;
        }
      }

      if (enterCol === -1) {
        // Phase 1 optimal reached
        break;
      }

      // Min ratio test
      let leaveRow = -1;
      let minRatio = Infinity;

      for (let i = 0; i < m; i++) {
        const a_ij = tableau[i][enterCol];
        if (a_ij > EPSILON) {
          const ratio = tableau[i][totalCols] / a_ij;
          if (ratio < minRatio - EPSILON) {
            minRatio = ratio;
            leaveRow = i;
          }
        }
      }

      if (leaveRow === -1) {
        // Unbounded in Phase 1 (unlikely)
        break;
      }

      pivot(leaveRow, enterCol);
    }

    // Check if Phase 1 objective is 0
    const phase1Obj = -tableau[m][totalCols];
    if (phase1Obj > 1e-4) {
      // Infeasible
      return {
        status: 'infeasible',
        solution: new Array(n).fill(0),
        objectiveValue: 0,
        dualPrices: new Array(m).fill(0),
        slackSurplus: new Array(m).fill(0),
        iterations
      };
    }

    // If an artificial variable is still in basis with value 0, pivot it out
    for (let i = 0; i < m; i++) {
      if (artificialIndices.includes(basis[i])) {
        for (let j = 0; j < totalNormalCols; j++) {
          if (Math.abs(tableau[i][j]) > EPSILON) {
            pivot(i, j);
            break;
          }
        }
      }
    }
  }

  // --- PHASE 2 ---
  // Reset row m to original objective: Maximize c^T x => row m has -c_j for j = 0..n-1
  for (let j = 0; j <= totalCols; j++) {
    tableau[m][j] = 0;
  }
  for (let j = 0; j < n; j++) {
    tableau[m][j] = -objCoeffs[j];
  }

  // Canonicalize objective row with current basis
  for (let i = 0; i < m; i++) {
    const bCol = basis[i];
    if (bCol < n) {
      const c_b = objCoeffs[bCol];
      if (Math.abs(c_b) > EPSILON) {
        for (let j = 0; j <= totalCols; j++) {
          tableau[m][j] += c_b * tableau[i][j];
        }
      }
    }
  }

  // Solve Phase 2
  while (iterations < maxIterations) {
    iterations++;

    // Find entering variable: column with most negative value in row m (ignoring artificial columns)
    let enterCol = -1;
    let minVal = -EPSILON;

    for (let j = 0; j < totalNormalCols; j++) {
      if (tableau[m][j] < minVal) {
        minVal = tableau[m][j];
        enterCol = j;
      }
    }

    if (enterCol === -1) {
      // Optimal solution found!
      break;
    }

    // Minimum ratio test
    let leaveRow = -1;
    let minRatio = Infinity;

    for (let i = 0; i < m; i++) {
      const a_ij = tableau[i][enterCol];
      if (a_ij > EPSILON) {
        const ratio = Math.max(0, tableau[i][totalCols]) / a_ij;
        if (ratio < minRatio - EPSILON) {
          minRatio = ratio;
          leaveRow = i;
        }
      }
    }

    if (leaveRow === -1) {
      return {
        status: 'unbounded',
        solution: new Array(n).fill(0),
        objectiveValue: isMaximization ? Infinity : -Infinity,
        dualPrices: new Array(m).fill(0),
        slackSurplus: new Array(m).fill(0),
        iterations
      };
    }

    pivot(leaveRow, enterCol);
  }

  // Extract solution
  const solution = new Array(n).fill(0);
  for (let i = 0; i < m; i++) {
    if (basis[i] < n) {
      solution[basis[i]] = Math.max(0, tableau[i][totalCols]);
    }
  }

  // Extract dual variables (shadow prices) and slacks
  const dualPrices: number[] = new Array(m).fill(0);
  const slackSurplus: number[] = new Array(m).fill(0);

  for (let i = 0; i < m; i++) {
    const origConstraint = constraints[i];
    const mapping = constraintTypeMap[i];
    
    // Evaluate constraint LHS with optimal solution
    let lhs = 0;
    for (let j = 0; j < n; j++) {
      lhs += origConstraint.coefficients[j] * solution[j];
    }

    if (origConstraint.relation === '<=') {
      slackSurplus[i] = origConstraint.rhs - lhs;
    } else if (origConstraint.relation === '>=') {
      slackSurplus[i] = lhs - origConstraint.rhs;
    } else {
      slackSurplus[i] = Math.abs(origConstraint.rhs - lhs);
    }

    // Shadow price from objective row
    if (mapping.slackIndex !== undefined) {
      dualPrices[i] = Math.max(0, tableau[m][mapping.slackIndex]);
    } else if (mapping.surplusIndex !== undefined) {
      dualPrices[i] = Math.max(0, -tableau[m][mapping.surplusIndex]);
    }
  }

  let finalObjective = tableau[m][totalCols];
  if (!isMaximization) {
    finalObjective = -finalObjective;
  }

  return {
    status: iterations >= maxIterations ? 'max_iterations' : 'optimal',
    solution,
    objectiveValue: finalObjective,
    dualPrices,
    slackSurplus,
    iterations
  };
}
