import { Scenario } from '../../types/scenario';
import { 
  ObjectiveType, 
  OptimizationResult, 
  ServiceAllocationResult, 
  ResourceSlackResult, 
  BindingConstraintInfo 
} from '../../types/optimization';
import { buildLPProblem, OBJECTIVE_CONFIGS } from './formulation';
import { solveSimplex } from './simplex';
import { solveMILP } from './branchAndBound';

export function runOptimization(scenario: Scenario, objectiveType: ObjectiveType): OptimizationResult {
  const startTime = performance.now();

  // Basic model validation
  if (scenario.services.length === 0 || scenario.resources.length === 0) {
    return {
      status: 'invalid_model',
      statusMessage: 'Model is invalid: services and resources must not be empty.',
      objectiveType,
      objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
      optimalObjectiveValue: 0,
      allocations: {},
      serviceResults: [],
      resourceResults: [],
      bindingConstraints: [],
      stats: {
        solverType: 'LP (Simplex)',
        iterations: 0,
        nodesExplored: 0,
        executionTimeMs: 0,
        totalVariables: 0,
        integerVariables: 0,
        totalConstraints: 0
      },
      timestamp: new Date().toISOString(),
      rawSolutionVector: []
    };
  }

  // Check for obvious invalid bounds (e.g. minAllocation > maxAllocation or negative capacity)
  for (const s of scenario.services) {
    if (s.minAllocation > s.maxAllocation || s.minAllocation < 0 || s.demand < 0) {
      return {
        status: 'invalid_model',
        statusMessage: `Invalid bounds in service "${s.name}": minimum allocation exceeds maximum or is negative.`,
        objectiveType,
        objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
        optimalObjectiveValue: 0,
        allocations: {},
        serviceResults: [],
        resourceResults: [],
        bindingConstraints: [],
        stats: {
          solverType: 'LP (Simplex)',
          iterations: 0,
          nodesExplored: 0,
          executionTimeMs: 0,
          totalVariables: scenario.services.length,
          integerVariables: scenario.services.filter(s => s.variableType === 'integer').length,
          totalConstraints: scenario.resources.length
        },
        timestamp: new Date().toISOString(),
        rawSolutionVector: []
      };
    }
  }

  for (const r of scenario.resources) {
    if (r.totalAvailable < 0) {
      return {
        status: 'invalid_model',
        statusMessage: `Invalid resource "${r.name}": total available capacity cannot be negative.`,
        objectiveType,
        objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
        optimalObjectiveValue: 0,
        allocations: {},
        serviceResults: [],
        resourceResults: [],
        bindingConstraints: [],
        stats: {
          solverType: 'LP (Simplex)',
          iterations: 0,
          nodesExplored: 0,
          executionTimeMs: 0,
          totalVariables: scenario.services.length,
          integerVariables: scenario.services.filter(s => s.variableType === 'integer').length,
          totalConstraints: scenario.resources.length
        },
        timestamp: new Date().toISOString(),
        rawSolutionVector: []
      };
    }
  }

  // Build LP Problem
  const problem = buildLPProblem(scenario, objectiveType);
  const integerIndices = problem.variables
    .map((v, i) => v.isInteger ? i : -1)
    .filter(i => i !== -1);

  const lowerBounds = problem.variables.map(v => v.lowerBound);
  const upperBounds = problem.variables.map(v => v.upperBound);

  const isMILP = integerIndices.length > 0;
  let rawStatus: 'optimal' | 'infeasible' | 'unbounded' | 'node_limit' | 'max_iterations' = 'optimal';
  let solution: number[] = [];
  let objectiveValue = 0;
  let dualPrices: number[] = [];
  let iterations = 0;
  let nodesExplored = 1;

  try {
    if (isMILP) {
      const milpRes = solveMILP({
        numVariables: problem.numVariables,
        objectiveCoefficients: problem.objectiveCoefficients,
        constraints: problem.constraints.map(c => ({
          coefficients: c.coefficients,
          relation: c.relation,
          rhs: c.rhs
        })),
        isMaximization: true,
        integerVariableIndices: integerIndices,
        variableLowerBounds: lowerBounds,
        variableUpperBounds: upperBounds,
        maxNodes: 2500
      });

      rawStatus = milpRes.status;
      solution = milpRes.solution;
      objectiveValue = milpRes.objectiveValue;
      dualPrices = milpRes.dualPrices;
      iterations = milpRes.simplexIterations;
      nodesExplored = milpRes.nodesExplored;
    } else {
      // Pure continuous LP
      // Add bound constraints directly
      const allConstraints = [...problem.constraints];
      problem.variables.forEach((v, i) => {
        if (v.lowerBound > 0) {
          const coeffs = new Array(problem.numVariables).fill(0);
          coeffs[i] = 1;
          allConstraints.push({
            id: `lb-${v.id}`,
            name: `Min ${v.name}`,
            type: 'min_allocation',
            coefficients: coeffs,
            relation: '>=',
            rhs: v.lowerBound
          });
        }
        if (Number.isFinite(v.upperBound)) {
          const coeffs = new Array(problem.numVariables).fill(0);
          coeffs[i] = 1;
          allConstraints.push({
            id: `ub-${v.id}`,
            name: `Max ${v.name}`,
            type: 'max_allocation',
            coefficients: coeffs,
            relation: '<=',
            rhs: v.upperBound
          });
        }
      });

      const lpRes = solveSimplex({
        numVariables: problem.numVariables,
        objectiveCoefficients: problem.objectiveCoefficients,
        constraints: allConstraints.map(c => ({
          coefficients: c.coefficients,
          relation: c.relation,
          rhs: c.rhs
        })),
        isMaximization: true
      });

      rawStatus = lpRes.status === 'max_iterations' ? 'max_iterations' : lpRes.status;
      solution = lpRes.solution;
      objectiveValue = lpRes.objectiveValue;
      dualPrices = lpRes.dualPrices.slice(0, problem.constraints.length);
      iterations = lpRes.iterations;
      nodesExplored = 1;
    }
  } catch (err: any) {
    return {
      status: 'error',
      statusMessage: `Solver error: ${err?.message || 'Unexpected calculation failure'}`,
      objectiveType,
      objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
      optimalObjectiveValue: 0,
      allocations: {},
      serviceResults: [],
      resourceResults: [],
      bindingConstraints: [],
      stats: {
        solverType: isMILP ? 'MILP (Branch & Bound)' : 'LP (Simplex)',
        iterations,
        nodesExplored,
        executionTimeMs: performance.now() - startTime,
        totalVariables: problem.numVariables,
        integerVariables: integerIndices.length,
        totalConstraints: problem.constraints.length
      },
      timestamp: new Date().toISOString(),
      rawSolutionVector: []
    };
  }

  const executionTimeMs = performance.now() - startTime;

  if (rawStatus === 'infeasible') {
    return {
      status: 'infeasible',
      statusMessage: 'Infeasible: The hospital resource constraints cannot satisfy the mandatory minimum service allocations or strict capacity limits.',
      objectiveType,
      objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
      optimalObjectiveValue: 0,
      allocations: {},
      serviceResults: [],
      resourceResults: [],
      bindingConstraints: [],
      stats: {
        solverType: isMILP ? 'MILP (Branch & Bound)' : 'LP (Simplex)',
        iterations,
        nodesExplored,
        executionTimeMs,
        totalVariables: problem.numVariables,
        integerVariables: integerIndices.length,
        totalConstraints: problem.constraints.length
      },
      timestamp: new Date().toISOString(),
      rawSolutionVector: []
    };
  }

  if (rawStatus === 'unbounded') {
    return {
      status: 'unbounded',
      statusMessage: 'Unbounded: The mathematical model has no finite upper bound given current constraints.',
      objectiveType,
      objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
      optimalObjectiveValue: Infinity,
      allocations: {},
      serviceResults: [],
      resourceResults: [],
      bindingConstraints: [],
      stats: {
        solverType: isMILP ? 'MILP (Branch & Bound)' : 'LP (Simplex)',
        iterations,
        nodesExplored,
        executionTimeMs,
        totalVariables: problem.numVariables,
        integerVariables: integerIndices.length,
        totalConstraints: problem.constraints.length
      },
      timestamp: new Date().toISOString(),
      rawSolutionVector: []
    };
  }

  // Construct Detailed Allocations & Metrics
  const allocations: Record<string, number> = {};
  const serviceResults: ServiceAllocationResult[] = [];
  const bindingConstraints: BindingConstraintInfo[] = [];

  scenario.services.forEach((svc, i) => {
    const val = solution[i] ?? 0;
    const finalAllocated = svc.variableType === 'integer' ? Math.round(val) : Number(val.toFixed(2));
    allocations[svc.id] = finalAllocated;

    const rate = svc.demand > 0 ? (finalAllocated / svc.demand) * 100 : 100;
    const unmet = Math.max(0, svc.demand - finalAllocated);
    const benefitContribution = finalAllocated * svc.benefit;

    serviceResults.push({
      serviceId: svc.id,
      serviceName: svc.name,
      demand: svc.demand,
      allocated: finalAllocated,
      fulfillmentRate: Math.min(100, Number(rate.toFixed(1))),
      unmetDemand: Number(unmet.toFixed(1)),
      isInteger: svc.variableType === 'integer',
      benefitContribution: Number(benefitContribution.toFixed(1))
    });

    // Check if lower bound is binding
    if (Math.abs(finalAllocated - svc.minAllocation) < 1e-4) {
      bindingConstraints.push({
        id: `binding-lb-${svc.id}`,
        name: `${svc.name} Min Allocation`,
        category: 'Lower Bound',
        lhsValue: finalAllocated,
        relation: '>=',
        rhsValue: svc.minAllocation,
        slack: 0,
        isBinding: true
      });
    }

    // Check if demand / upper bound is binding
    const upperLimit = Math.min(svc.maxAllocation, svc.demand);
    if (Math.abs(finalAllocated - upperLimit) < 1e-4) {
      bindingConstraints.push({
        id: `binding-ub-${svc.id}`,
        name: `${svc.name} Demand / Max Limit`,
        category: 'Upper Bound',
        lhsValue: finalAllocated,
        relation: '<=',
        rhsValue: upperLimit,
        slack: 0,
        isBinding: true
      });
    }
  });

  // Construct Resource Slacks & Binding Constraints
  const resourceResults: ResourceSlackResult[] = [];

  scenario.resources.forEach((res, j) => {
    let used = 0;
    scenario.services.forEach((svc, i) => {
      const coeff = scenario.coefficients[svc.id]?.[res.id] || 0;
      used += coeff * (allocations[svc.id] || 0);
    });

    const slack = Math.max(0, res.totalAvailable - used);
    const utilizationRate = res.totalAvailable > 0 ? (used / res.totalAvailable) * 100 : 0;
    const isBinding = slack <= 1e-4 || utilizationRate >= 99.99;
    const shadowPrice = dualPrices[j] ? Number(dualPrices[j].toFixed(4)) : 0;

    resourceResults.push({
      resourceId: res.id,
      resourceName: res.name,
      totalAvailable: res.totalAvailable,
      totalUsed: Number(used.toFixed(2)),
      slack: Number(slack.toFixed(2)),
      utilizationRate: Number(utilizationRate.toFixed(1)),
      isBinding,
      shadowPrice
    });

    if (isBinding) {
      bindingConstraints.push({
        id: `binding-res-${res.id}`,
        name: `${res.name} Bottleneck`,
        category: 'Resource',
        lhsValue: Number(used.toFixed(2)),
        relation: '<=',
        rhsValue: res.totalAvailable,
        slack: Number(slack.toFixed(2)),
        isBinding: true,
        shadowPrice
      });
    }
  });

  return {
    status: 'optimal',
    statusMessage: isMILP 
      ? `Optimal integer allocation converged via Branch & Bound across ${nodesExplored} node${nodesExplored > 1 ? 's' : ''} in ${executionTimeMs.toFixed(1)} ms.`
      : `Optimal continuous allocation computed via Two-Phase Simplex in ${iterations} iteration${iterations > 1 ? 's' : ''} (${executionTimeMs.toFixed(1)} ms).`,
    objectiveType,
    objectiveName: OBJECTIVE_CONFIGS[objectiveType].name,
    optimalObjectiveValue: Number(objectiveValue.toFixed(2)),
    allocations,
    serviceResults,
    resourceResults,
    bindingConstraints,
    stats: {
      solverType: isMILP ? 'MILP (Branch & Bound)' : 'LP (Simplex)',
      iterations,
      nodesExplored,
      executionTimeMs: Number(executionTimeMs.toFixed(2)),
      totalVariables: problem.numVariables,
      integerVariables: integerIndices.length,
      totalConstraints: problem.constraints.length
    },
    timestamp: new Date().toISOString(),
    rawSolutionVector: solution
  };
}
