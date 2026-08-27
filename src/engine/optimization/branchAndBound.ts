import { solveSimplex, SimplexConstraint, SimplexInput, SimplexOutput } from './simplex';

export interface MILPInput {
  numVariables: number;
  objectiveCoefficients: number[];
  constraints: SimplexConstraint[];
  isMaximization: boolean;
  integerVariableIndices: number[]; // Indices of variables required to be integer
  variableLowerBounds?: number[];
  variableUpperBounds?: number[];
  maxNodes?: number;
}

export interface MILPOutput {
  status: 'optimal' | 'infeasible' | 'unbounded' | 'node_limit';
  solution: number[];
  objectiveValue: number;
  dualPrices: number[];
  slackSurplus: number[];
  nodesExplored: number;
  simplexIterations: number;
}

interface BBNode {
  constraints: SimplexConstraint[];
  lowerBounds: number[];
  upperBounds: number[];
  depth: number;
}

const EPSILON = 1e-5;

export function solveMILP(input: MILPInput): MILPOutput {
  const {
    numVariables,
    objectiveCoefficients,
    constraints: baseConstraints,
    isMaximization,
    integerVariableIndices,
    variableLowerBounds = new Array(numVariables).fill(0),
    variableUpperBounds = new Array(numVariables).fill(Infinity),
    maxNodes = 2000
  } = input;

  // If no integer variables, directly run LP Simplex with variable bounds converted to constraints
  const initialConstraints = [...baseConstraints];
  for (let j = 0; j < numVariables; j++) {
    if (variableLowerBounds[j] > 0) {
      const coeffs = new Array(numVariables).fill(0);
      coeffs[j] = 1;
      initialConstraints.push({ coefficients: coeffs, relation: '>=', rhs: variableLowerBounds[j] });
    }
    if (Number.isFinite(variableUpperBounds[j])) {
      const coeffs = new Array(numVariables).fill(0);
      coeffs[j] = 1;
      initialConstraints.push({ coefficients: coeffs, relation: '<=', rhs: variableUpperBounds[j] });
    }
  }

  if (integerVariableIndices.length === 0) {
    const lpRes = solveSimplex({
      numVariables,
      objectiveCoefficients,
      constraints: initialConstraints,
      isMaximization
    });

    return {
      status: lpRes.status === 'max_iterations' ? 'node_limit' : lpRes.status,
      solution: lpRes.solution,
      objectiveValue: lpRes.objectiveValue,
      dualPrices: lpRes.dualPrices.slice(0, baseConstraints.length),
      slackSurplus: lpRes.slackSurplus.slice(0, baseConstraints.length),
      nodesExplored: 1,
      simplexIterations: lpRes.iterations
    };
  }

  // Branch and Bound Queue (Priority queue / Stack for Depth-First or Best-Bound)
  let bestSolution: number[] | null = null;
  let bestObjective = isMaximization ? -Infinity : Infinity;
  let bestDuals: number[] = new Array(baseConstraints.length).fill(0);
  let bestSlacks: number[] = new Array(baseConstraints.length).fill(0);

  let totalSimplexIterations = 0;
  let nodesExplored = 0;

  const stack: BBNode[] = [{
    constraints: [...baseConstraints],
    lowerBounds: [...variableLowerBounds],
    upperBounds: [...variableUpperBounds],
    depth: 0
  }];

  while (stack.length > 0 && nodesExplored < maxNodes) {
    const node = stack.pop()!;
    nodesExplored++;

    // Build node constraints including bounds
    const nodeConstraints: SimplexConstraint[] = [...node.constraints];
    for (let j = 0; j < numVariables; j++) {
      if (node.lowerBounds[j] > 0) {
        const coeffs = new Array(numVariables).fill(0);
        coeffs[j] = 1;
        nodeConstraints.push({ coefficients: coeffs, relation: '>=', rhs: node.lowerBounds[j] });
      }
      if (Number.isFinite(node.upperBounds[j])) {
        const coeffs = new Array(numVariables).fill(0);
        coeffs[j] = 1;
        nodeConstraints.push({ coefficients: coeffs, relation: '<=', rhs: node.upperBounds[j] });
      }
    }

    // Solve continuous LP relaxation
    const lpRes = solveSimplex({
      numVariables,
      objectiveCoefficients,
      constraints: nodeConstraints,
      isMaximization
    });

    totalSimplexIterations += lpRes.iterations;

    // Prune by Infeasibility
    if (lpRes.status === 'infeasible') {
      continue;
    }

    if (lpRes.status === 'unbounded') {
      return {
        status: 'unbounded',
        solution: lpRes.solution,
        objectiveValue: isMaximization ? Infinity : -Infinity,
        dualPrices: lpRes.dualPrices.slice(0, baseConstraints.length),
        slackSurplus: lpRes.slackSurplus.slice(0, baseConstraints.length),
        nodesExplored,
        simplexIterations: totalSimplexIterations
      };
    }

    // Prune by Bound
    if (isMaximization && lpRes.objectiveValue <= bestObjective + EPSILON) {
      continue;
    }
    if (!isMaximization && lpRes.objectiveValue >= bestObjective - EPSILON) {
      continue;
    }

    // Check Integrality
    let mostFractionalVar = -1;
    let maxFractionality = 0;

    for (const varIdx of integerVariableIndices) {
      const val = lpRes.solution[varIdx];
      const distFromInt = Math.abs(val - Math.round(val));
      if (distFromInt > EPSILON && distFromInt > maxFractionality) {
        maxFractionality = distFromInt;
        mostFractionalVar = varIdx;
      }
    }

    if (mostFractionalVar === -1) {
      // All integer-restricted variables are integer!
      // Found a candidate integer solution
      const currentObj = lpRes.objectiveValue;
      if (isMaximization ? currentObj > bestObjective : currentObj < bestObjective) {
        bestObjective = currentObj;
        bestSolution = lpRes.solution.map((v, i) => integerVariableIndices.includes(i) ? Math.round(v) : v);
        bestDuals = lpRes.dualPrices.slice(0, baseConstraints.length);
        bestSlacks = lpRes.slackSurplus.slice(0, baseConstraints.length);
      }
      continue; // Prune by integrality
    }

    // Branch on mostFractionalVar
    const val = lpRes.solution[mostFractionalVar];
    const floorVal = Math.floor(val);
    const ceilVal = Math.ceil(val);

    // Branch 1: x_k <= floor(val)
    if (floorVal >= node.lowerBounds[mostFractionalVar]) {
      const newUpper = [...node.upperBounds];
      newUpper[mostFractionalVar] = Math.min(newUpper[mostFractionalVar], floorVal);
      stack.push({
        constraints: [...node.constraints],
        lowerBounds: [...node.lowerBounds],
        upperBounds: newUpper,
        depth: node.depth + 1
      });
    }

    // Branch 2: x_k >= ceil(val)
    if (ceilVal <= node.upperBounds[mostFractionalVar]) {
      const newLower = [...node.lowerBounds];
      newLower[mostFractionalVar] = Math.max(newLower[mostFractionalVar], ceilVal);
      stack.push({
        constraints: [...node.constraints],
        lowerBounds: newLower,
        upperBounds: [...node.upperBounds],
        depth: node.depth + 1
      });
    }
  }

  if (bestSolution === null) {
    return {
      status: nodesExplored >= maxNodes ? 'node_limit' : 'infeasible',
      solution: new Array(numVariables).fill(0),
      objectiveValue: 0,
      dualPrices: new Array(baseConstraints.length).fill(0),
      slackSurplus: new Array(baseConstraints.length).fill(0),
      nodesExplored,
      simplexIterations: totalSimplexIterations
    };
  }

  return {
    status: 'optimal',
    solution: bestSolution,
    objectiveValue: bestObjective,
    dualPrices: bestDuals,
    slackSurplus: bestSlacks,
    nodesExplored,
    simplexIterations: totalSimplexIterations
  };
}
