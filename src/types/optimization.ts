export type ObjectiveType = 
  | 'MAX_PATIENTS'
  | 'MAX_BENEFIT'
  | 'MAX_EMERGENCY_PRIORITY'
  | 'MIN_UNUSED_RESOURCES'
  | 'MIN_OPERATIONAL_COST';

export type SolverStatus = 'optimal' | 'infeasible' | 'unbounded' | 'invalid_model' | 'error';

export interface ObjectiveConfig {
  type: ObjectiveType;
  name: string;
  description: string;
  formulaLatex: string;
}

export interface LPConstraint {
  id: string;
  name: string;
  type: 'resource' | 'demand' | 'min_allocation' | 'max_allocation' | 'custom';
  coefficients: number[]; // size n
  relation: '<=' | '>=' | '==';
  rhs: number;
}

export interface LPVariable {
  id: string;
  name: string;
  lowerBound: number;
  upperBound: number;
  isInteger: boolean;
  objectiveCoeff: number;
}

export interface LPProblem {
  numVariables: number;
  variables: LPVariable[];
  constraints: LPConstraint[];
  objectiveType: 'maximize' | 'minimize';
  objectiveCoefficients: number[]; // length n
  objectiveName: string;
}

export interface BindingConstraintInfo {
  id: string;
  name: string;
  category: 'Resource' | 'Service Demand' | 'Lower Bound' | 'Upper Bound';
  lhsValue: number;
  relation: string;
  rhsValue: number;
  slack: number;
  isBinding: boolean;
  shadowPrice?: number;
}

export interface ServiceAllocationResult {
  serviceId: string;
  serviceName: string;
  demand: number;
  allocated: number;
  fulfillmentRate: number; // percentage (0 - 100)
  unmetDemand: number;
  isInteger: boolean;
  benefitContribution: number;
}

export interface ResourceSlackResult {
  resourceId: string;
  resourceName: string;
  totalAvailable: number;
  totalUsed: number;
  slack: number;
  utilizationRate: number; // percentage (0 - 100)
  isBinding: boolean;
  shadowPrice: number;
}

export interface OptimizationResult {
  status: SolverStatus;
  statusMessage: string;
  objectiveType: ObjectiveType;
  objectiveName: string;
  optimalObjectiveValue: number;
  allocations: Record<string, number>;
  serviceResults: ServiceAllocationResult[];
  resourceResults: ResourceSlackResult[];
  bindingConstraints: BindingConstraintInfo[];
  stats: {
    solverType: 'LP (Simplex)' | 'MILP (Branch & Bound)';
    iterations: number;
    nodesExplored: number;
    executionTimeMs: number;
    totalVariables: number;
    integerVariables: number;
    totalConstraints: number;
  };
  timestamp: string;
  rawSolutionVector: number[];
}
