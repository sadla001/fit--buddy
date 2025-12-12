import React, { useEffect } from 'react';
import { WorkoutDay } from '../types';
import { Activity, Clock, Zap } from 'lucide-react';

interface Props {
  plan: WorkoutDay[];
  loading: boolean;
}

const WorkoutPanel: React.FC<Props> = ({ plan, loading }) => {
  useEffect(() => {
    if (plan && plan.length > 0 && !loading) {
        console.debug("WorkoutPanel received plan:", plan.length, "days");
    }
  }, [plan, loading]);

  if (loading) {
    return (
      <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-gray-400 animate-pulse">Designing your program...</p>
      </div>
    );
  }

  if (!plan || plan.length === 0) {
    return (
      <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex items-center justify-center text-gray-500">
        No workout plan generated yet.
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-white/5 h-full flex flex-col overflow-hidden">
      <div className="p-6 border-b border-white/5 bg-gradient-to-r from-surface to-surfaceHighlight">
        <h2 className="text-xl font-bold text-white flex items-center">
          <Activity className="mr-2 text-accent" size={20} />
          Your Mission
        </h2>
        <p className="text-sm text-gray-400 mt-1">
           {plan.length} Day Custom Protocol
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {(plan || []).map((day) => (
          <div key={day.day} className="relative pl-8 border-l-2 border-white/10 last:border-0 pb-2">
            <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-primary border-4 border-surface box-content"></div>
            
            <div className="mb-4">
              <h3 className="text-lg font-bold text-white">Day {day.day}: {day.focus}</h3>
            </div>

            <div className="space-y-3">
              {(day.exercises || []).map((ex, idx) => (
                <div key={idx} className="bg-white/5 rounded-lg p-3 hover:bg-white/10 transition-colors group">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-medium text-gray-200">{ex.name}</span>
                    <div className="flex items-center space-x-3 text-xs text-gray-400 font-mono">
                      <span className="flex items-center"><Zap size={10} className="mr-1"/>{ex.sets} sets</span>
                      <span className="flex items-center"><Clock size={10} className="mr-1"/>{ex.reps}</span>
                    </div>
                  </div>
                  {ex.notes && (
                    <p className="text-xs text-gray-500 group-hover:text-gray-400 transition-colors">
                      💡 {ex.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkoutPanel;