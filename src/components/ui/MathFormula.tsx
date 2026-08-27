import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { cn } from '@/lib/utils';

interface MathFormulaProps {
  formula: string;
  block?: boolean;
  className?: string;
}

export function MathFormula({ formula, block = false, className }: MathFormulaProps) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(formula, {
        displayMode: block,
        throwOnError: false,
      });
    } catch (err) {
      return formula;
    }
  }, [formula, block]);

  return (
    <span
      className={cn(
        "font-serif",
        block && "block my-2 overflow-x-auto py-1",
        className
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
