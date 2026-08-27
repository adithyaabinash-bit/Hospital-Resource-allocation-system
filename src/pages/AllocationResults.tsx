import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useOptimization } from '@/store/OptimizationContext';
import { useScenario } from '@/store/ScenarioContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { KPICard } from '@/components/ui/KPICard';
import { EmptyState } from '@/components/ui/States';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  PieChart, 
  Pie, 
  Legend 
} from 'recharts';
import { 
  PieChart as PieIcon, 
  Play, 
  TrendingUp, 
  Users, 
  Layers, 
  AlertCircle, 
  CheckCircle, 
  Activity,
  ArrowRight
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#6366f1', '#14b8a6'];

export default function AllocationResults() {
  const navigate = useNavigate();
  const { result } = useOptimization();
  const { scenario } = useScenario();

  if (!result || result.status !== 'optimal') {
    return (
      <div className="space-y-6">
        <div className="border-b border-border pb-5">
          <h1 className="text-2xl font-bold tracking-tight">Patient Allocation & Utilization Visualizer</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Visual breakdown of optimal patient distributions, unmet demand, and capacity consumption.
          </p>
        </div>

        <EmptyState
          icon={<PieIcon className="h-12 w-12 text-muted-foreground" />}
          title="No Active Optimization Solution"
          description="Execute the optimization solver to compute exact hospital service allocations and generate comprehensive visual reports."
          action={
            <button
              onClick={() => navigate('/optimization')}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors shadow-sm"
            >
              <Play className="h-4 w-4 fill-current" />
              Go to Optimization Engine
            </button>
          }
        />
      </div>
    );
  }

  // Data for Service Demand vs Allocated Bar Chart
  const serviceChartData = result.serviceResults.map((s) => ({
    name: s.serviceName,
    Demanded: s.demand,
    Allocated: s.allocated,
    Unmet: s.unmetDemand,
    fulfillmentRate: s.fulfillmentRate
  }));

  // Data for Allocation Distribution Pie Chart
  const pieChartData = result.serviceResults
    .filter(s => s.allocated > 0)
    .map(s => ({
      name: s.serviceName,
      value: s.allocated
    }));

  // Data for Resource Utilization Chart
  const resourceChartData = result.resourceResults.map(r => ({
    name: r.resourceName,
    Utilized: r.totalUsed,
    Available: r.totalAvailable,
    Slack: r.slack,
    rate: r.utilizationRate,
    isBinding: r.isBinding
  }));

  const totalPatientsAllocated = Object.values(result.allocations).reduce((a, b) => a + b, 0);
  const totalDemand = scenario.services.reduce((a, b) => a + b.demand, 0);
  const overallFulfillment = totalDemand > 0 ? (totalPatientsAllocated / totalDemand) * 100 : 100;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">Optimal Patient Allocation Visualizer</h1>
            <Badge variant="success" className="text-xs">OPTIMAL SOLUTION</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Computed under objective: <strong className="text-foreground">{result.objectiveName}</strong>
          </p>
        </div>

        <button
          onClick={() => navigate('/optimization')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-border bg-card hover:bg-muted text-foreground transition-colors self-start md:self-auto"
        >
          Modify Objective or Re-run
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Total Demand vs Allocated"
          value={`${totalPatientsAllocated.toLocaleString()} / ${totalDemand.toLocaleString()}`}
          description={`Overall fulfillment: ${overallFulfillment.toFixed(1)}%`}
          icon={<Users className="h-4 w-4 text-primary" />}
        />
        <KPICard
          title="Optimal Objective Value"
          value={result.optimalObjectiveValue.toLocaleString()}
          description={result.objectiveName}
          icon={<TrendingUp className="h-4 w-4 text-success-green" />}
        />
        <KPICard
          title="Active Bottlenecks"
          value={`${result.bindingConstraints.filter(c => c.category === 'Resource').length} Resources`}
          description="Constraints at 100% capacity"
          icon={<AlertCircle className="h-4 w-4 text-warning-amber" />}
        />
        <KPICard
          title="Convergence Time"
          value={`${result.stats.executionTimeMs} ms`}
          description={`${result.stats.solverType} • ${result.stats.iterations} Simplex pivots`}
          icon={<Activity className="h-4 w-4 text-zinc-900 font-medium" />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Service Demand vs Allocation Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Service Demand Fulfillment Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717a" fontSize={11} angle={-15} textAnchor="end" />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fafafa', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                  <Bar dataKey="Demanded" fill="#52525b" radius={[4, 4, 0, 0]} name="Patient Demand" />
                  <Bar dataKey="Allocated" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Optimal Allocation" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Allocation Share Pie Chart */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Allocation Distribution Share</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fafafa', fontSize: '12px' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Resource Utilization & Slack Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Resource Utilization vs Capacity Limit</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={resourceChartData} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" horizontal={false} />
                <XAxis type="number" stroke="#71717a" fontSize={11} />
                <YAxis dataKey="name" type="category" stroke="#71717a" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fafafa', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Utilized" fill="#06b6d4" radius={[0, 4, 4, 0]} name="Used Capacity" />
                <Bar dataKey="Slack" fill="#3f3f46" radius={[0, 4, 4, 0]} name="Unused Slack" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
