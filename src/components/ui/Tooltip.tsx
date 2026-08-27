import React, { useState, useRef } from 'react';
import { HelpCircle } from 'lucide-react';
import { twMerge } from 'tailwind-merge';

export function Tooltip({ 
  content, 
  children, 
  className 
}: { 
  content: React.ReactNode; 
  children?: React.ReactNode;
  className?: string;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = () => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
    }
    setIsVisible(true);
  };

  const hide = () => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 100);
  };

  return (
    <div 
      className={twMerge("relative inline-flex items-center", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children || <HelpCircle className="w-4 h-4 text-zinc-500 cursor-help" />}
      
      {isVisible && (
        <div className="absolute z-50 w-64 p-2.5 text-xs text-zinc-800 bg-zinc-100 border border-zinc-300 rounded shadow-xl -top-2 left-full ml-2 transform -translate-y-1/2 before:content-[''] before:absolute before:top-1/2 before:-left-1 before:-mt-1 before:w-2 before:h-2 before:bg-zinc-100 before:border-l before:border-b before:border-zinc-300 before:rotate-45">
          {content}
        </div>
      )}
    </div>
  );
}
