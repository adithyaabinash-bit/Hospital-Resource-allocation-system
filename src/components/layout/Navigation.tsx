import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/store/AuthContext';
import { 
  LayoutDashboard, 
  Settings2, 
  Activity, 
  PieChart, 
  Calculator, 
  Microscope, 
  TrendingUp, 
  ShieldAlert, 
  GitMerge, 
  FileBox, 
  FileText,
  Settings,
  Menu,
  X,
  Target,
  LogOut,
  User
} from 'lucide-react';

const mainNavItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/scenario-builder', label: 'Scenario Builder', icon: Settings2 },
  { path: '/optimization', label: 'Optimization', icon: Target },
  { path: '/allocation-results', label: 'Allocation Results', icon: PieChart },
];

const numericalLabItems = [
  { path: '/numerical-system', label: 'Numerical System', icon: Calculator },
  { path: '/solver-lab', label: 'Solver Lab', icon: Microscope },
  { path: '/convergence', label: 'Convergence', icon: TrendingUp },
  { path: '/stability', label: 'Stability', icon: ShieldAlert },
  { path: '/sensitivity', label: 'Sensitivity', icon: GitMerge },
  { path: '/solver-comparison', label: 'Solver Comparison', icon: Activity },
  { path: '/matrix-explorer', label: 'Matrix Explorer', icon: FileBox },
];

const researchItems = [
  { path: '/scenario-comparison', label: 'Scenario Comparison', icon: GitMerge },
  { path: '/research-experiments', label: 'Batch Experiments', icon: Microscope },
  { path: '/reports', label: 'Reports', icon: FileText },
  { path: '/settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/80 lg:hidden" 
          onClick={() => setIsOpen(false)}
        />
      )}
      
      {/* Sidebar content */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 border-r border-zinc-200 bg-white flex flex-col transition-transform duration-300 lg:translate-x-0 lg:static",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between px-6 border-b border-zinc-200">
          <span className="text-lg font-bold tracking-tight text-zinc-900">Lab/OS</span>
          <button className="lg:hidden" onClick={() => setIsOpen(false)}>
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4">
          <NavSection title="Hospital Command" items={mainNavItems} onClick={() => setIsOpen(false)} />
          <NavSection title="Numerical Lab" items={numericalLabItems} onClick={() => setIsOpen(false)} />
          <NavSection title="Research" items={researchItems} onClick={() => setIsOpen(false)} />
        </div>
      </aside>
    </>
  );
}

function NavSection({ title, items, onClick }: { title: string, items: any[], onClick: () => void }) {
  return (
    <div className="mb-8 px-4">
      <h4 className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
        {title}
      </h4>
      <nav className="space-y-0.5">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onClick}
            className={({ isActive }) => cn(
              "flex items-center gap-3 rounded-md px-2.5 py-2 text-sm font-medium transition-all duration-200",
              isActive 
                ? "bg-zinc-100 text-zinc-900 shadow-sm ring-1 ring-zinc-200/50 scale-[1.02] transform" 
                : "text-zinc-500 hover:bg-zinc-50 transition-colors duration-200 cursor-default hover:text-zinc-900"
            )}
          >
            <item.icon className={cn("h-4 w-4", "transition-colors")} />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function TopNav({ onMenuClick }: { onMenuClick: () => void }) {
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-4 border-b border-zinc-200 bg-white/90 backdrop-blur-md px-6 shadow-sm">
      <button 
        className="lg:hidden text-zinc-500 hover:text-zinc-900" 
        onClick={onMenuClick}
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex flex-1 items-center justify-between">
        <h1 className="text-xs font-semibold tracking-widest uppercase text-zinc-800">
          Hospital Resource Allocation & Numerical Algebra Lab
        </h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 px-3 py-1 rounded-full shadow-sm">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] font-mono font-semibold tracking-wider text-zinc-600 uppercase">System Online</span>
          </div>
          
          <div className="h-4 w-px bg-zinc-200 mx-2 hidden sm:block"></div>
          
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-semibold text-zinc-900">{user?.name}</span>
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider">{user?.role}</span>
            </div>
            <div className="h-8 w-8 rounded-full bg-zinc-100 flex items-center justify-center border border-zinc-200">
              <User className="h-4 w-4 text-zinc-600" />
            </div>
            <button 
              onClick={logout}
              className="p-1.5 text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 rounded-md transition-colors ml-1"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
