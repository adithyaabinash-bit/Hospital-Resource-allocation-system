import React from 'react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useScenario } from '@/store/ScenarioContext';
import { useOptimization } from '@/store/OptimizationContext';
import { KPICard } from '@/components/ui/KPICard';
import { ResourceUtilizationCard } from '@/components/ui/ResourceUtilizationCard';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { 
  Activity, 
  Users, 
  Bed, 
  Stethoscope, 
  Play, 
  Sliders, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  TrendingUp,
  Cpu
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const { scenario } = useScenario();
  const { result } = useOptimization();

  const totalDemand = scenario.services.reduce((a, b) => a + b.demand, 0);
  const totalAllocated = result?.status === 'optimal'
    ? Object.values(result.allocations).reduce((a, b) => a + b, 0)
    : 0;

  const totalAvailableBeds = scenario.resources.find(r => r.name.toLowerCase().includes('bed'))?.totalAvailable || 
    scenario.resources[0]?.totalAvailable || 0;

  return (
    <motion.div className="space-y-6 pb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Hospital Operations & Optimization Command Center</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Active Scenario: <strong className="text-foreground">{scenario.name}</strong> • {scenario.services.length} services, {scenario.resources.length} resource categories.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/scenario-builder')}
            className="flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-colors"
          >
            <Sliders className="h-4 w-4 text-zinc-900 font-medium" />
            Edit Scenario
          </button>
          <button
            onClick={() => navigate('/optimization')}
            className="flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground transition-all shadow-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Run Optimization Engine
          </button>
        </div>
      </div>
      
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard 
          title="Total Service Demand" 
          value={`${totalDemand.toLocaleString()} pts`}
          description={`${scenario.services.length} hospital departments`}
          icon={<Users className="h-4 w-4 text-primary" />}
        />
        <KPICard 
          title="Optimization Status" 
          value={result?.status === 'optimal' ? 'Optimal Solved' : 'Ready to Run'}
          description={result?.status === 'optimal' ? `${totalAllocated} patients allocated` : 'No active solution'}
          icon={<Activity className="h-4 w-4 text-success-green" />}
        />
        <KPICard 
          title="Primary Bed Capacity" 
          value={`${totalAvailableBeds} units`}
          description="Inpatient capacity pool"
          icon={<Bed className="h-4 w-4 text-zinc-900 font-medium" />}
        />
        <KPICard 
          title="Resource Categories" 
          value={`${scenario.resources.length} active`}
          description="Physicians, beds, nurses, ORs, ICUs"
          icon={<Stethoscope className="h-4 w-4 text-warning-amber" />}
        />
      </div>

      {/* Grid: Resource Constraints & Optimization Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold">Active Resource Capacities</h3>
            <button
              onClick={() => navigate('/scenario-builder')}
              className="text-xs text-primary hover:underline"
            >
              Configure in Scenario Builder →
            </button>
          </div>

          <div className="space-y-3">
            {scenario.resources.slice(0, 4).map(res => {
              let used = 0;
              if (result?.status === 'optimal') {
                scenario.services.forEach(svc => {
                  const coeff = scenario.coefficients[svc.id]?.[res.id] || 0;
                  used += coeff * (result.allocations[svc.id] || 0);
                });
              }

              const unit = res.name.toLowerCase().includes('bed') ? 'beds' :
                res.name.toLowerCase().includes('staff') || res.name.toLowerCase().includes('nurse') || res.name.toLowerCase().includes('doctor') ? 'personnel' :
                res.name.toLowerCase().includes('room') || res.name.toLowerCase().includes('or') ? 'rooms' : 'units';

              return (
                <ResourceUtilizationCard 
                  key={res.id}
                  title={res.name}
                  used={Number(used.toFixed(1))}
                  total={res.totalAvailable}
                  unit={unit}
                />
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="text-base font-semibold">Mathematical Optimization Engine</h3>
          
          <Card className="h-[280px] flex flex-col justify-between">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between font-mono">
                <span className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-primary" />
                  SIMPLEX & MILP CORE
                </span>
                <Badge variant={result?.status === 'optimal' ? 'success' : 'outline'}>
                  {result?.status === 'optimal' ? 'CONVERGED' : 'STANDBY'}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center text-xs space-y-3 font-mono">
              {result?.status === 'optimal' ? (
                <div className="space-y-2">
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span className="text-muted-foreground">Optimal Objective:</span>
                    <span className="text-success-green font-bold">{result.optimalObjectiveValue}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span className="text-muted-foreground">Solver Algorithm:</span>
                    <span className="text-foreground">{result.stats.solverType}</span>
                  </div>
                  <div className="flex justify-between border-b border-border/50 pb-1.5">
                    <span className="text-muted-foreground">Simplex Pivots / Nodes:</span>
                    <span className="text-foreground">{result.stats.iterations} iters / {result.stats.nodesExplored} nodes</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Active Bottlenecks:</span>
                    <span className="text-warning-amber font-bold">
                      {result.bindingConstraints.filter(c => c.category === 'Resource').length} resources binding
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <p>Linear & Mixed-Integer Simplex Solver is idle.</p>
                  <p className="mt-1 text-[11px] opacity-70">Ready to compute optimal allocations for {scenario.services.length} services.</p>
                </div>
              )}
            </CardContent>
            <div className="p-3 border-t border-border bg-muted/20 flex justify-end">
              <button
                onClick={() => navigate('/optimization')}
                className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
              >
                Open Optimization Engine
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
