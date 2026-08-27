import { Scenario } from '../../types/scenario';
import { OptimizationResult } from '../../types/optimization';
import { LinearSystem, DerivedConstraintSource } from '../../types/numerical';

/**
 * Extracts all available active and binding constraints from the optimization solution
 * so researchers can construct custom linear subsystems (Ax = b).
 */
export function extractAvailableConstraints(
  scenario: Scenario,
  result: OptimizationResult | null
): DerivedConstraintSource[] {
  const constraints: DerivedConstraintSource[] = [];
  const numServices = scenario.services.length;

  // 1. Resource Constraints
  scenario.resources.forEach((res, resIdx) => {
    const coeffs = scenario.services.map(svc => scenario.coefficients[svc.id]?.[res.id] || 0);
    let lhsValue = 0;
    if (result && result.status === 'optimal') {
      scenario.services.forEach((svc, i) => {
        lhsValue += coeffs[i] * (result.allocations[svc.id] || 0);
      });
    }

    const slack = Math.max(0, res.totalAvailable - lhsValue);
    const isBinding = result?.status === 'optimal' ? (slack <= 1e-4) : false;

    const nonZeroTerms = scenario.services
      .map((svc, i) => {
        const c = coeffs[i];
        if (Math.abs(c) < 1e-4) return null;
        return `${c} x_{${i + 1}}`;
      })
      .filter(Boolean);
    const eqLatex = `${nonZeroTerms.join(' + ') || '0'} = ${res.totalAvailable}`;

    constraints.push({
      id: `res-${res.id}`,
      name: `${res.name} Capacity`,
      category: 'Resource Capacity',
      equationLatex: eqLatex,
      coefficients: coeffs,
      rhs: res.totalAvailable,
      slack: Number(slack.toFixed(2)),
      isBinding,
      // Default to selected if binding
      selected: isBinding
    });
  });

  // 2. Service Demand / Upper Bounds
  scenario.services.forEach((svc, i) => {
    const coeffs = new Array(numServices).fill(0);
    coeffs[i] = 1;
    const maxVal = Math.min(svc.maxAllocation, svc.demand);
    const allocated = result?.allocations[svc.id] || 0;
    const isBinding = result?.status === 'optimal' ? Math.abs(allocated - maxVal) < 1e-4 : false;

    constraints.push({
      id: `ub-${svc.id}`,
      name: `${svc.name} Demand Limit`,
      category: 'Demand Limit',
      equationLatex: `x_{${i + 1}} = ${maxVal}`,
      coefficients: coeffs,
      rhs: maxVal,
      slack: Math.max(0, maxVal - allocated),
      isBinding,
      selected: isBinding
    });
  });

  // 3. Service Lower Bounds
  scenario.services.forEach((svc, i) => {
    if (svc.minAllocation > 0) {
      const coeffs = new Array(numServices).fill(0);
      coeffs[i] = 1;
      const allocated = result?.allocations[svc.id] || 0;
      const isBinding = result?.status === 'optimal' ? Math.abs(allocated - svc.minAllocation) < 1e-4 : false;

      constraints.push({
        id: `lb-${svc.id}`,
        name: `${svc.name} Min Allocation`,
        category: 'Lower Bound',
        equationLatex: `x_{${i + 1}} = ${svc.minAllocation}`,
        coefficients: coeffs,
        rhs: svc.minAllocation,
        slack: Math.max(0, allocated - svc.minAllocation),
        isBinding,
        selected: isBinding && !constraints.find(c => c.id === `ub-${svc.id}`)?.selected
      });
    }
  });

  return constraints;
}

/**
 * Builds a valid LinearSystem (Ax = b) from a set of selected constraint equations.
 * 
 * Supports both full variable dimensionality or reduced active subspace.
 */
export function deriveLinearSystem(scenario: Scenario): LinearSystem {
  const allConstraints = extractAvailableConstraints(scenario, null);
  const m = scenario.services.length;
  const selectedIds = allConstraints.slice(0, m).map(c => c.id);
  return buildLinearSystemFromConstraints(scenario, allConstraints, selectedIds, false);
}

export function buildLinearSystemFromConstraints(
  scenario: Scenario,
  allConstraints: DerivedConstraintSource[],
  selectedIds: string[],
  reduceToActiveVariables: boolean = false
): LinearSystem {
  const selectedConstraints = allConstraints.filter(c => selectedIds.includes(c.id));
  const totalVars = scenario.services.length;

  if (selectedConstraints.length === 0) {
    return {
      id: `derived-empty-${Date.now()}`,
      name: 'Empty Derived Linear System',
      description: 'No constraints selected to form the linear system.',
      source: 'optimization_derived',
      A: [],
      b: [],
      xVariables: [],
      rowNames: [],
      sourceConstraints: allConstraints,
      createdAt: new Date().toISOString()
    };
  }

  // Determine active variables
  let activeVarIndices: number[] = [];
  if (reduceToActiveVariables) {
    const varUsed = new Set<number>();
    selectedConstraints.forEach(c => {
      c.coefficients.forEach((val, idx) => {
        if (Math.abs(val) > 1e-6) varUsed.add(idx);
      });
    });
    activeVarIndices = Array.from(varUsed).sort((a, b) => a - b);
  } else {
    activeVarIndices = Array.from({ length: totalVars }, (_, i) => i);
  }

  const m = selectedConstraints.length;
  const n = activeVarIndices.length;

  const A: number[][] = Array.from({ length: m }, () => new Array(n).fill(0));
  const b: number[] = new Array(m).fill(0);
  const rowNames: string[] = [];

  selectedConstraints.forEach((c, rowIdx) => {
    b[rowIdx] = c.rhs;
    rowNames.push(c.name);
    activeVarIndices.forEach((varIdx, colIdx) => {
      A[rowIdx][colIdx] = c.coefficients[varIdx] || 0;
    });
  });

  const xVariables = activeVarIndices.map(idx => scenario.services[idx]?.name || `x_${idx + 1}`);

  return {
    id: `derived-${Date.now()}`,
    name: 'Linear System Derived from Selected Optimization Constraints',
    description: `Constructed from ${m} active boundary equations across ${n} decision variables. Represents the local equality subsystem at the optimal operating point.`,
    source: 'optimization_derived',
    A,
    b,
    xVariables,
    rowNames,
    sourceConstraints: allConstraints.map(c => ({
      ...c,
      selected: selectedIds.includes(c.id)
    })),
    createdAt: new Date().toISOString()
  };
}
