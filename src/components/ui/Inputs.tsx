import React from 'react';
import { cn } from '@/lib/utils';

interface SliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  valueDisplay?: string | number;
}

export function Slider({ className, label, valueDisplay, ...props }: SliderProps) {
  return (
    <div className={cn("w-full", className)}>
      {(label || valueDisplay !== undefined) && (
        <div className="flex justify-between items-center mb-2">
          {label && <label className="text-sm font-medium text-muted-foreground">{label}</label>}
          {valueDisplay !== undefined && <span className="text-sm font-mono">{valueDisplay}</span>}
        </div>
      )}
      <input
        type="range"
        className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
        {...props}
      />
    </div>
  );
}

interface NumericInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export function NumericInput({ className, label, ...props }: NumericInputProps) {
  return (
    <div className={cn("w-full", className)}>
      {label && <label className="block text-sm font-medium text-muted-foreground mb-1.5">{label}</label>}
      <input
        type="number"
        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      />
    </div>
  );
}

interface SelectControlProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: { value: string; label: string }[];
}

export function SelectControl({ className, label, options, ...props }: SelectControlProps) {
  return (
    <div className={cn("w-full", className)}>
      {label && <label className="block text-sm font-medium text-muted-foreground mb-1.5">{label}</label>}
      <select
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
