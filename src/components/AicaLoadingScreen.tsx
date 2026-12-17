import React from 'react';
import { AicaLogo } from './AicaLogo';

interface AicaLoadingScreenProps {
  message?: string;
  compact?: boolean;
}

export const AicaLoadingScreen: React.FC<AicaLoadingScreenProps> = ({
  message = 'Preparing your conceptual workspace...',
  compact = false,
}) => {
  return (
    <div
      className={
        compact
          ? 'p-8 flex flex-col items-center justify-center gap-4 text-center'
          : 'min-h-[60vh] flex flex-col items-center justify-center gap-5 p-6 text-center'
      }
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
        <AicaLogo layout="full" showTagline size="lg" />
      </div>
      <div className="space-y-1.5">
        <div className="w-40 h-1 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden mx-auto">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-blue-600 via-purple-600 to-teal-500 animate-pulse" />
        </div>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{message}</p>
      </div>
    </div>
  );
};
