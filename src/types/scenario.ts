export interface Resource {
  id: string;
  name: string;
  totalAvailable: number;
}

export interface Service {
  id: string;
  name: string;
  demand: number;
  benefit: number;
  minAllocation: number;
  maxAllocation: number;
  variableType: 'continuous' | 'integer';
}

export type CoefficientMatrix = Record<string, Record<string, number>>; // serviceId -> resourceId -> coefficient

export interface Scenario {
  id: string;
  name: string;
  resources: Resource[];
  services: Service[];
  coefficients: CoefficientMatrix;
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}
