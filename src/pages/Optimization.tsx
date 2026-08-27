import React, { useState, useMemo } from 'react';
import { useScenario } from '@/store/ScenarioContext';
import { useOptimization } from '@/store/OptimizationContext';
import { OBJECTIVE_CONFIGS, generateLatexFormulation } from '@/engine/optimization/formulation';
import { ObjectiveType } from '@/types/optimization';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { KPICard } from '@/components/ui/KPICard';
import { ResourceUtilizationCard } from '@/components/ui/ResourceUtilizationCard';
import { DataTable } from '@/components/ui/DataTable';
import { WarningPanel, ErrorPanel, InfoPanel } from '@/components/ui/Panels';
import { MathFormula } from '@/components/ui/MathFormula';
import { Modal } from '@/components/ui/Modal';
import { 
  Play, 
  RotateCcw, 
  Layers, 
  Activity, 
  Cpu, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Sliders, 
  BookOpen, 
  TrendingUp, 
  Target, 
  Sparkles,
  Zap,
  Percent
} from 'lucide-react';

export default function Optimization() {
  const { scenario } = useScenario();
  const { objectiveType, setObjectiveType, result, isSolving, solve, clearResult } = useOptimization();
  const [showFormulationModal, setShowFormulationModal] = useState(false);

  const formulation = useMemo(() => {
    return generateLatexFormulation(scenario, objectiveType);
  }, [scenario, objectiveType]);

  const activeObjectiveConfig = OBJECTIVE_CONFIGS[objectiveType];

  return (
    <div className="space-y-6 pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Hospital Allocation Optimization Engine</h1>
            <Badge variant="outline" className="font-mono text-xs">
              {scenario.services.some(s => s.variableType === 'integer') ? 'MILP Solver' : 'LP Simplex'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Formulate and execute linear & mixed-integer programming models for clinical resource allocation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowFormulationModal(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-colors"
          >
            <BookOpen className="h-4 w-4 text-primary" />
            View Math Formulation
          </button>

          {result && (
            <button
              onClick={clearResult}
              className="flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-border hover:bg-muted text-muted-foreground transition-colors"
              title="Reset solution"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}

          <button
            onClick={solve}
            disabled={isSolving}
            className="flex items-center gap-2 px-5 py-2 rounded-md text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-sm active:scale-95 disabled:opacity-50"
          >
            {isSolving ? (
              <>
                <Activity className="h-4 w-4 animate-spin" />
                Computing Exact Optimum...
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                Run Optimization
              </>
            )}
          </button>
        </div>
      </div>

      {/* Objective & Formulation Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Objective Function Selection
              </CardTitle>
              <span className="text-xs font-mono text-muted-foreground">MAXIMIZE cᵀx</span>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {(Object.keys(OBJECTIVE_CONFIGS) as ObjectiveType[]).map((key) => {
                const config = OBJECTIVE_CONFIGS[key];
                const isSelected = objectiveType === key;
                return (
                  <button
                    key={key}
                    onClick={() => setObjectiveType(key)}
                    className={`p-3 rounded-lg text-left border transition-all text-xs flex flex-col justify-between ${
                      isSelected 
                        ? 'border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary' 
                        : 'border-border bg-background/50 hover:bg-muted/40 text-muted-foreground'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-foreground mb-1">{config.name}</div>
                      <p className="text-[11px] opacity-80 line-clamp-2 leading-relaxed">{config.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-3.5 rounded-lg border border-border bg-background/60">
              <div className="text-xs text-muted-foreground font-mono mb-1">CURRENT MATHEMATICAL OBJECTIVE:</div>
              <div className="text-primary font-mono text-sm overflow-x-auto py-1">
                <MathFormula formula={formulation.objectiveLatex} block />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Model Architecture Summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers className="h-4 w-4 text-zinc-900 font-medium" />
              Model Complexity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between py-1.5 border-b border-border/60">
              <span className="text-muted-foreground">Decision Variables (n):</span>
              <span className="font-mono font-bold text-foreground">{scenario.services.length} services</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/60">
              <span className="text-muted-foreground">Integer Variables:</span>
              <span className="font-mono font-bold text-zinc-900 font-medium">
                {scenario.services.filter(s => s.variableType === 'integer').length} (MILP)
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/60">
              <span className="text-muted-foreground">Continuous Variables:</span>
              <span className="font-mono font-bold text-foreground">
                {scenario.services.filter(s => s.variableType === 'continuous').length} (LP)
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-border/60">
              <span className="text-muted-foreground">Resource Constraints (m):</span>
              <span className="font-mono font-bold text-foreground">{scenario.resources.length} constraints</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-muted-foreground">Bound & Demand Limits:</span>
              <span className="font-mono font-bold text-foreground">{scenario.services.length * 2} limits</span>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setShowFormulationModal(true)}
                className="w-full py-2 text-center text-xs text-primary hover:underline"
              >
                Inspect full Ax ≤ b constraint equations →
              </button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Decision Variables & Bounds Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center justify-between">
            <span>Decision Variables & Mathematical Bounds</span>
            <span className="text-xs font-mono text-muted-foreground font-normal">xᵢ = Patient Allocation</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                  <th className="p-2.5 text-left font-medium">Variable</th>
                  <th className="p-2.5 text-left font-medium">Service Department</th>
                  <th className="p-2.5 text-center font-medium">Variable Domain</th>
                  <th className="p-2.5 text-right font-medium">Min Bound (lᵢ)</th>
                  <th className="p-2.5 text-right font-medium">Demand (dᵢ)</th>
                  <th className="p-2.5 text-right font-medium">Max Bound (uᵢ)</th>
                  <th className="p-2.5 text-right font-medium">Benefit (cᵢ)</th>
                  {result && result.status === 'optimal' && (
                    <th className="p-2.5 text-right font-semibold text-primary">Optimal xᵢ*</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 font-mono text-xs">
                {scenario.services.map((svc, i) => {
                  const optVal = result?.allocations[svc.id];
                  return (
                    <tr key={svc.id} className="hover:bg-muted/20">
                      <td className="p-2.5 font-bold text-zinc-900 font-medium">x_{i + 1}</td>
                      <td className="p-2.5 font-sans font-medium text-foreground">{svc.name}</td>
                      <td className="p-2.5 text-center">
                        <Badge variant="outline" className="text-[10px] py-0 px-2">
                          {svc.variableType === 'integer' ? 'Integer (ℤ≥0)' : 'Continuous (ℝ≥0)'}
                        </Badge>
                      </td>
                      <td className="p-2.5 text-right">{svc.minAllocation}</td>
                      <td className="p-2.5 text-right">{svc.demand}</td>
                      <td className="p-2.5 text-right">{svc.maxAllocation}</td>
                      <td className="p-2.5 text-right text-success-green">{svc.benefit}</td>
                      {result && result.status === 'optimal' && (
                        <td className="p-2.5 text-right font-bold text-primary text-sm">
                          {optVal !== undefined ? optVal : '-'}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Solver Status Banner */}
      {result && (
        <div>
          {result.status === 'optimal' && (
            <div className="p-4 rounded-lg border border-success-green/40 bg-success-green/10 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-success-green shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-success-green text-sm flex items-center gap-2">
                    Optimal Solution Found
                    <Badge variant="success" className="text-[10px] py-0">CONVERGED</Badge>
                  </h4>
                  <p className="text-xs text-foreground/90 mt-1">{result.statusMessage}</p>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block">
                <span className="text-[11px] text-muted-foreground block font-mono">EXECUTION TIME</span>
                <span className="text-sm font-mono font-bold text-success-green">{result.stats.executionTimeMs} ms</span>
              </div>
            </div>
          )}

          {result.status === 'infeasible' && (
            <ErrorPanel title="Optimization Infeasible">
              <p>{result.statusMessage}</p>
              <div className="mt-2 text-xs text-error-red/80 font-mono">
                Suggestions: Lower the minimum service allocation thresholds in the Scenario Builder or increase capacity for the bottleneck resources.
              </div>
            </ErrorPanel>
          )}

          {result.status === 'unbounded' && (
            <WarningPanel title="Optimization Unbounded">
              <p>{result.statusMessage}</p>
            </WarningPanel>
          )}

          {result.status === 'invalid_model' && (
            <WarningPanel title="Invalid Model Constraints">
              <p>{result.statusMessage}</p>
            </WarningPanel>
          )}

          {result.status === 'error' && (
            <ErrorPanel title="Solver Engine Failure">
              <p>{result.statusMessage}</p>
            </ErrorPanel>
          )}
        </div>
      )}

      {/* Results Section */}
      {result && result.status === 'optimal' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Optimal Objective Value (Z*)"
              value={result.optimalObjectiveValue.toLocaleString()}
              icon={<Zap className="h-4 w-4 text-primary" />}
            />
            <KPICard
              title="Total Patients Allocated"
              value={Object.values(result.allocations).reduce((a, b) => a + b, 0).toLocaleString()}
              icon={<Percent className="h-4 w-4 text-zinc-900 font-medium" />}
            />
            <KPICard
              title="Solver Algorithm"
              value={result.stats.solverType}
              icon={<Cpu className="h-4 w-4 text-muted-foreground" />}
            />
            <KPICard
              title="Simplex Pivots / Nodes"
              value={`${result.stats.iterations} iters / ${result.stats.nodesExplored} node${result.stats.nodesExplored > 1 ? 's' : ''}`}
              icon={<Clock className="h-4 w-4 text-muted-foreground" />}
            />
          </div>

          {/* Allocation Breakdown & Demand Fulfillment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Service Fulfillment */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Patient Demand Fulfillment</span>
                  <span className="text-xs font-mono text-muted-foreground font-normal">Allocated vs Demanded</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.serviceResults.map((s) => (
                  <div key={s.serviceId} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-foreground">{s.serviceName}</span>
                      <span className="font-mono text-muted-foreground">
                        {s.allocated} / {s.demand} pts ({s.fulfillmentRate}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          s.fulfillmentRate >= 100 
                            ? 'bg-success-green' 
                            : s.fulfillmentRate >= 70 
                            ? 'bg-primary' 
                            : 'bg-warning-amber'
                        }`}
                        style={{ width: `${Math.min(100, s.fulfillmentRate)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Resource Utilization & Slacks */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Resource Utilization & Slack (b - Ax)</span>
                  <span className="text-xs font-mono text-muted-foreground font-normal">Capacity Limits</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {result.resourceResults.map((r) => (
                  <div key={r.resourceId} className="space-y-1.5">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-foreground flex items-center gap-1.5">
                        {r.resourceName}
                        {r.isBinding && (
                          <Badge variant="error" className="text-[9px] py-0 px-1">
                            BOTTLENECK
                          </Badge>
                        )}
                      </span>
                      <span className="font-mono text-muted-foreground">
                        {r.totalUsed} / {r.totalAvailable} ({r.utilizationRate}%) • Slack: {r.slack}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          r.isBinding 
                            ? 'bg-error-red' 
                            : r.utilizationRate >= 80 
                            ? 'bg-warning-amber' 
                            : 'bg-cyan-500'
                        }`}
                        style={{ width: `${Math.min(100, r.utilizationRate)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          {/* Active & Binding Constraints Analysis */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning-amber" />
                    Active & Binding Constraints (Slack = 0)
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Constraints currently restricting higher objective values. These represent primary clinical bottlenecks.
                  </p>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  {result.bindingConstraints.length} Active Constraints
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {result.bindingConstraints.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No binding constraints detected.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                        <th className="p-2.5 text-left font-medium">Category</th>
                        <th className="p-2.5 text-left font-medium">Constraint Name</th>
                        <th className="p-2.5 text-right font-medium">Current LHS (A x)</th>
                        <th className="p-2.5 text-center font-medium">Relation</th>
                        <th className="p-2.5 text-right font-medium">Capacity RHS (b)</th>
                        <th className="p-2.5 text-right font-medium">Slack (b - Ax)</th>
                        <th className="p-2.5 text-right font-medium">Shadow Price (Dual π)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 font-mono text-xs">
                      {result.bindingConstraints.map((bc) => (
                        <tr key={bc.id} className="hover:bg-muted/20">
                          <td className="p-2.5">
                            <Badge 
                              variant={bc.category === 'Resource' ? 'error' : 'warning'} 
                              className="text-[10px] py-0"
                            >
                              {bc.category}
                            </Badge>
                          </td>
                          <td className="p-2.5 font-sans font-medium text-foreground">{bc.name}</td>
                          <td className="p-2.5 text-right font-bold text-foreground">{bc.lhsValue}</td>
                          <td className="p-2.5 text-center text-muted-foreground">{bc.relation}</td>
                          <td className="p-2.5 text-right font-bold text-foreground">{bc.rhsValue}</td>
                          <td className="p-2.5 text-right text-success-green font-bold">{bc.slack}</td>
                          <td className="p-2.5 text-right text-zinc-900 font-medium">
                            {bc.shadowPrice !== undefined ? bc.shadowPrice : 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal: View Full Mathematical Formulation */}
      <Modal
        isOpen={showFormulationModal}
        onClose={() => setShowFormulationModal(false)}
        title="Full Mathematical Optimization Formulation"
        className="max-w-3xl"
      >
        <div className="space-y-6 text-sm">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">1. Objective Function</h4>
            <div className="p-3 bg-muted/40 rounded-lg border border-border overflow-x-auto">
              <MathFormula formula={formulation.objectiveLatex} block />
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Maximize cumulative utility determined by the selected objective criteria: <strong>{activeObjectiveConfig.name}</strong>.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 font-medium mb-2">
              2. Resource Capacity Constraints (A x ≤ b)
            </h4>
            <div className="space-y-2 max-h-60 overflow-y-auto p-3 bg-muted/40 rounded-lg border border-border">
              {formulation.resourceConstraintsLatex.map((latex, idx) => (
                <div key={idx} className="overflow-x-auto py-1 border-b border-border/40 last:border-0">
                  <MathFormula formula={latex} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-warning-amber mb-2">
              3. Service Bounds & Demand Constraints
            </h4>
            <div className="space-y-2 max-h-48 overflow-y-auto p-3 bg-muted/40 rounded-lg border border-border">
              {formulation.demandBoundsLatex.map((latex, idx) => (
                <div key={idx} className="overflow-x-auto py-1 border-b border-border/40 last:border-0">
                  <MathFormula formula={latex} />
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              4. Variable Domain & Integer Restrictions
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto p-3 bg-muted/40 rounded-lg border border-border">
              {formulation.variableDomainLatex.map((latex, idx) => (
                <div key={idx} className="overflow-x-auto py-0.5">
                  <MathFormula formula={latex} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
