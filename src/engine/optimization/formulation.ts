import { Scenario } from '../../types/scenario';
import { ObjectiveType, LPProblem, LPConstraint, LPVariable, ObjectiveConfig } from '../../types/optimization';

export const OBJECTIVE_CONFIGS: Record<ObjectiveType, ObjectiveConfig> = {
  MAX_PATIENTS: {
    type: 'MAX_PATIENTS',
    name: 'Maximize Total Patients Served',
    description: 'Allocates resources to treat the maximum total count of patients across all clinical services.',
    formulaLatex: '\\max Z = \\sum_{i=1}^n x_i'
  },
  MAX_BENEFIT: {
    type: 'MAX_BENEFIT',
    name: 'Maximize Weighted Healthcare Benefit',
    description: 'Maximizes the cumulative clinical utility, weighted by each department\'s benefit score.',
    formulaLatex: '\\max Z = \\sum_{i=1}^n \\text{Benefit}_i \\cdot x_i'
  },
  MAX_EMERGENCY_PRIORITY: {
    type: 'MAX_EMERGENCY_PRIORITY',
    name: 'Maximize Emergency & Acute Priority',
    description: 'Heavily prioritizes acute life-saving departments (Emergency, ICU, Cardiology, Surgery).',
    formulaLatex: '\\max Z = \\sum_{i=1}^n (\\text{Benefit}_i \\cdot w_i^{\\text{acute}}) \\cdot x_i'
  },
  MIN_UNUSED_RESOURCES: {
    type: 'MIN_UNUSED_RESOURCES',
    name: 'Minimize Unused Resources (Maximize Utilization)',
    description: 'Maximizes aggregate capacity utilization across doctors, nurses, beds, ORs, and ICUs.',
    formulaLatex: '\\max Z = \\sum_{i=1}^n \\left( \\sum_{j=1}^m \\frac{A_{j,i}}{b_j} \\right) x_i'
  },
  MIN_OPERATIONAL_COST: {
    type: 'MIN_OPERATIONAL_COST',
    name: 'Maximize Net Operational Efficiency',
    description: 'Balances clinical benefit against resource consumption cost coefficients.',
    formulaLatex: '\\max Z = \\sum_{i=1}^n (\\text{Benefit}_i - \\text{UnitCost}_i) \\cdot x_i'
  }
};

export function getObjectiveCoefficients(scenario: Scenario, objectiveType: ObjectiveType): number[] {
  const { services, resources, coefficients } = scenario;

  return services.map(svc => {
    switch (objectiveType) {
      case 'MAX_PATIENTS':
        return 1.0;

      case 'MAX_BENEFIT':
        return svc.benefit;

      case 'MAX_EMERGENCY_PRIORITY': {
        const sName = svc.name.toLowerCase();
        let acuteWeight = 1.0;
        if (sName.includes('icu')) acuteWeight = 4.0;
        else if (sName.includes('emergency')) acuteWeight = 3.5;
        else if (sName.includes('cardio') || sName.includes('surgery') || sName.includes('trauma')) acuteWeight = 2.5;
        else if (sName.includes('pediatric')) acuteWeight = 1.8;
        return svc.benefit * acuteWeight;
      }

      case 'MIN_UNUSED_RESOURCES': {
        // Aggregate normalized resource consumption per patient
        let totalNormalizedUsage = 0;
        resources.forEach(res => {
          const coeff = coefficients[svc.id]?.[res.id] || 0;
          if (res.totalAvailable > 0) {
            totalNormalizedUsage += (coeff / res.totalAvailable) * 100;
          }
        });
        return Math.max(0.1, totalNormalizedUsage);
      }

      case 'MIN_OPERATIONAL_COST': {
        // Estimated resource cost per patient
        let estimatedCost = 0;
        resources.forEach(res => {
          const coeff = coefficients[svc.id]?.[res.id] || 0;
          // Approximate shadow weights for resources
          const unitWeight = res.name.toLowerCase().includes('icu') ? 8 :
                             res.name.toLowerCase().includes('or') || res.name.toLowerCase().includes('operating') ? 6 :
                             res.name.toLowerCase().includes('doctor') ? 4 :
                             res.name.toLowerCase().includes('nurse') ? 2 : 1;
          estimatedCost += coeff * unitWeight;
        });
        return Math.max(0.5, svc.benefit * 2 - estimatedCost * 0.2);
      }

      default:
        return 1.0;
    }
  });
}

export function buildLPProblem(scenario: Scenario, objectiveType: ObjectiveType): LPProblem {
  const { services, resources, coefficients } = scenario;
  const objectiveCoefficients = getObjectiveCoefficients(scenario, objectiveType);

  const variables: LPVariable[] = services.map((svc, idx) => ({
    id: svc.id,
    name: svc.name,
    lowerBound: Math.max(0, svc.minAllocation),
    upperBound: Math.min(svc.maxAllocation, svc.demand),
    isInteger: svc.variableType === 'integer',
    objectiveCoeff: objectiveCoefficients[idx]
  }));

  const constraints: LPConstraint[] = [];

  // 1. Resource constraints: sum(A_{j, i} * x_i) <= b_j
  resources.forEach(res => {
    const rowCoeffs = services.map(svc => coefficients[svc.id]?.[res.id] ?? 0);
    constraints.push({
      id: `res-constraint-${res.id}`,
      name: `${res.name} Capacity`,
      type: 'resource',
      coefficients: rowCoeffs,
      relation: '<=',
      rhs: res.totalAvailable
    });
  });

  return {
    numVariables: variables.length,
    variables,
    constraints,
    objectiveType: 'maximize',
    objectiveCoefficients,
    objectiveName: OBJECTIVE_CONFIGS[objectiveType].name
  };
}

export function generateLatexFormulation(scenario: Scenario, objectiveType: ObjectiveType): {
  objectiveLatex: string;
  resourceConstraintsLatex: string[];
  demandBoundsLatex: string[];
  variableDomainLatex: string[];
} {
  const { services, resources, coefficients } = scenario;
  const c = getObjectiveCoefficients(scenario, objectiveType);

  // Objective function
  const objTerms = services.map((s, i) => `${c[i].toFixed(1)} x_{${i + 1}}`).join(' + ');
  const objectiveLatex = `\\max Z = ${objTerms}`;

  // Resource constraints
  const resourceConstraintsLatex = resources.map(res => {
    const nonZeroTerms = services
      .map((svc, i) => {
        const val = coefficients[svc.id]?.[res.id] || 0;
        if (Math.abs(val) < 1e-4) return null;
        return `${val} x_{${i + 1}}`;
      })
      .filter(Boolean);

    const lhs = nonZeroTerms.length > 0 ? nonZeroTerms.join(' + ') : '0';
    return `${lhs} \\le ${res.totalAvailable} \\quad \\text{(${res.name})}`;
  });

  // Demand & bounds
  const demandBoundsLatex = services.map((svc, i) => {
    return `${svc.minAllocation} \\le x_{${i + 1}} \\le ${Math.min(svc.maxAllocation, svc.demand)} \\quad \\text{(${svc.name})}`;
  });

  // Domain & Integer Restrictions
  const variableDomainLatex = services.map((svc, i) => {
    const typeStr = svc.variableType === 'integer' ? '\\mathbb{Z}_{\\ge 0}' : '\\mathbb{R}_{\\ge 0}';
    return `x_{${i + 1}} \\in ${typeStr} \\quad \\text{(${svc.name})}`;
  });

  return {
    objectiveLatex,
    resourceConstraintsLatex,
    demandBoundsLatex,
    variableDomainLatex
  };
}
