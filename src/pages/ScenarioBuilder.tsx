import React, { useState } from 'react';
import { useScenario } from '@/store/ScenarioContext';
import { presets } from '@/data/presets';
import { Tabs } from '@/components/ui/Tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ErrorPanel, WarningPanel, InfoPanel } from '@/components/ui/Panels';
import { NumericInput, SelectControl } from '@/components/ui/Inputs';
import { Save, AlertCircle, ArrowUp, ArrowDown, Trash2, Plus, Database } from 'lucide-react';

function PresetSelector() {
  const { scenario, loadPreset } = useScenario();
  
  return (
    <div className="flex items-center justify-between mb-6 p-4 rounded-lg bg-card border border-border">
      <div className="flex items-center gap-4">
        <div className="bg-primary/20 p-2 rounded-md">
          <Database className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-sm">Active Scenario</h3>
          <p className="text-xs text-muted-foreground">{scenario.name} (SYNTHETIC DEMONSTRATION DATA)</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <SelectControl 
          options={presets.map(p => ({ value: p.id, label: p.name }))}
          value={scenario.id}
          onChange={(e) => loadPreset(e.target.value)}
          className="w-64"
        />
      </div>
    </div>
  );
}

function ValidationStatus() {
  const { validation } = useScenario();
  
  if (validation.isValid && validation.warnings.length === 0) return null;
  
  return (
    <div className="space-y-4 mb-6">
      {!validation.isValid && (
        <ErrorPanel title="Validation Errors Found">
          <ul className="list-disc pl-5 mt-2 space-y-1">
            {validation.errors.map((err, i) => <li key={i}>{err}</li>)}
          </ul>
        </ErrorPanel>
      )}
      {validation.warnings.length > 0 && (
        <WarningPanel title="Validation Warnings">
          <ul className="list-disc pl-5 mt-2 space-y-1">
            {validation.warnings.map((warn, i) => <li key={i}>{warn}</li>)}
          </ul>
        </WarningPanel>
      )}
    </div>
  );
}

function ServicesEditor() {
  const { scenario, addService, removeService, updateService, reorderService } = useScenario();
  
  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-medium">Services & Demand</h3>
          <p className="text-sm text-muted-foreground">Configure hospital service departments and patient demand.</p>
        </div>
        <button 
          onClick={addService}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/80 transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Service
        </button>
      </div>
      
      <div className="grid gap-4">
        {scenario.services.map((svc, index) => (
          <Card key={svc.id}>
            <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-start md:items-center">
              <div className="flex flex-col gap-1 items-center shrink-0">
                <button 
                  onClick={() => reorderService(svc.id, 'up')}
                  disabled={index === 0}
                  className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button 
                  onClick={() => reorderService(svc.id, 'down')}
                  disabled={index === scenario.services.length - 1}
                  className="p-1 rounded hover:bg-muted disabled:opacity-30 transition-colors"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </div>
              
              <div className="flex-1 grid grid-cols-2 md:grid-cols-6 gap-4 w-full">
                <div className="col-span-2 md:col-span-1">
                  <label className="text-xs text-muted-foreground block mb-1">Name</label>
                  <input 
                    type="text" 
                    value={svc.name}
                    onChange={e => updateService(svc.id, { name: e.target.value })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Demand</label>
                  <input 
                    type="number" 
                    value={svc.demand}
                    onChange={e => updateService(svc.id, { demand: parseFloat(e.target.value) })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Priority</label>
                  <input 
                    type="number" 
                    value={svc.benefit}
                    onChange={e => updateService(svc.id, { benefit: parseFloat(e.target.value) })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Min/Max</label>
                  <div className="flex items-center gap-1">
                    <input 
                      type="number" 
                      value={svc.minAllocation}
                      onChange={e => updateService(svc.id, { minAllocation: parseFloat(e.target.value) })}
                      className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                    <span className="text-muted-foreground">-</span>
                    <input 
                      type="number" 
                      value={svc.maxAllocation}
                      onChange={e => updateService(svc.id, { maxAllocation: parseFloat(e.target.value) })}
                      className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Type</label>
                  <select
                    value={svc.variableType}
                    onChange={e => updateService(svc.id, { variableType: e.target.value as 'continuous' | 'integer' })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                  >
                    <option value="integer">Integer</option>
                    <option value="continuous">Continuous</option>
                  </select>
                </div>
              </div>
              
              <button 
                onClick={() => removeService(svc.id)}
                className="p-2 text-error-red hover:bg-error-red/10 rounded-md shrink-0 transition-colors self-center md:self-auto"
                title="Remove Service"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function ResourcesEditor() {
  const { scenario, addResource, removeResource, updateResource } = useScenario();
  
  return (
    <div className="space-y-4 mt-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-medium">Resource Capacities</h3>
          <p className="text-sm text-muted-foreground">Define available constraints for the optimization system.</p>
        </div>
        <button 
          onClick={addResource}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/80 transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Resource
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {scenario.resources.map(res => (
          <Card key={res.id}>
            <CardContent className="p-4 flex gap-4 items-center">
              <div className="flex-1 space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Name</label>
                  <input 
                    type="text" 
                    value={res.name}
                    onChange={e => updateResource(res.id, { name: e.target.value })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Total Available</label>
                  <input 
                    type="number" 
                    value={res.totalAvailable}
                    onChange={e => updateResource(res.id, { totalAvailable: parseFloat(e.target.value) })}
                    className="w-full bg-background border border-border rounded-md px-2 py-1 text-sm font-mono focus:ring-1 focus:ring-primary focus:outline-none"
                  />
                </div>
              </div>
              <button 
                onClick={() => removeResource(res.id)}
                className="p-2 text-error-red hover:bg-error-red/10 rounded-md shrink-0 transition-colors self-start mt-6"
                title="Remove Resource"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CoefficientEditor() {
  const { scenario, updateCoefficient } = useScenario();
  
  return (
    <div className="space-y-4 mt-4">
      <div className="mb-4">
        <h3 className="text-lg font-medium">Coefficient Matrix</h3>
        <p className="text-sm text-muted-foreground">Resource requirements per unit of service demand. Rows: Resources, Columns: Services.</p>
      </div>
      
      <div className="overflow-x-auto border border-border rounded-lg bg-card">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="p-3 text-left font-medium text-muted-foreground border-r border-border">Resource</th>
              {scenario.services.map(svc => (
                <th key={svc.id} className="p-3 text-center font-medium text-muted-foreground whitespace-nowrap min-w-[100px]">
                  {svc.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {scenario.resources.map(res => (
              <tr key={res.id} className="border-b border-border hover:bg-muted/20">
                <td className="p-3 border-r border-border bg-muted/10 font-medium text-foreground">
                  {res.name}
                </td>
                {scenario.services.map(svc => {
                  const val = scenario.coefficients[svc.id]?.[res.id] ?? 0;
                  return (
                    <td key={svc.id} className="p-1">
                      <input 
                        type="number"
                        value={val}
                        step="any"
                        onChange={e => updateCoefficient(svc.id, res.id, parseFloat(e.target.value))}
                        className="w-full text-center bg-transparent border-none rounded py-2 px-1 focus:ring-1 focus:ring-primary focus:bg-background focus:outline-none transition-colors"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <InfoPanel title="Matrix Context">
        This matrix forms the constraint matrix $A$ in the linear system $Ax \le b$, where $b$ represents the total available capacities.
      </InfoPanel>
    </div>
  );
}

export default function ScenarioBuilder() {
  const [activeTab, setActiveTab] = useState('services');
  const { validation } = useScenario();

  const tabs = [
    { id: 'services', label: 'Services & Demand' },
    { id: 'resources', label: 'Resource Capacities' },
    { id: 'matrix', label: 'Coefficient Matrix' }
  ];

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto w-full pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Scenario Builder</h1>
          <p className="text-muted-foreground text-sm mt-1">Configure allocation constraints for optimization modeling.</p>
        </div>
        <div className="flex items-center gap-3">
          {validation.isValid ? (
            <Badge variant="success" className="px-3 py-1">Valid Scenario</Badge>
          ) : (
            <Badge variant="error" className="px-3 py-1 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Invalid Scenario
            </Badge>
          )}
          <button className="flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-secondary/80 transition-colors">
            <Save className="h-4 w-4" /> Save Configuration
          </button>
        </div>
      </div>

      <PresetSelector />
      
      <ValidationStatus />

      <Tabs 
        tabs={tabs} 
        activeTab={activeTab} 
        onChange={setActiveTab} 
        className="mb-4"
      />

      <div className="flex-1 overflow-hidden">
        {activeTab === 'services' && <ServicesEditor />}
        {activeTab === 'resources' && <ResourcesEditor />}
        {activeTab === 'matrix' && <CoefficientEditor />}
      </div>
    </div>
  );
}
