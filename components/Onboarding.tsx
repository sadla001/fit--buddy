import React from 'react';
import { TrainingGoal, AppMode } from '../types';
import { Dumbbell, Activity, Flame, Battery, Plane, Home } from 'lucide-react';

interface Props {
  onComplete: (goal: TrainingGoal, mode: AppMode) => void;
}

const Onboarding: React.FC<Props> = ({ onComplete }) => {
  const [goal, setGoal] = React.useState<TrainingGoal | null>(null);
  const [mode, setMode] = React.useState<AppMode | null>(null);

  const goals = [
    { id: 'strength', label: 'Max Strength', icon: Dumbbell, desc: 'Neural drive & force production.' },
    { id: 'hypertrophy', label: 'Hypertrophy', icon: Activity, desc: 'Structural tissue remodeling.' },
    { id: 'weight_loss', label: 'Fat Loss', icon: Flame, desc: 'Metabolic optimization & retention.' },
    { id: 'stamina', label: 'Stamina', icon: Battery, desc: 'Bioenergetic system development.' },
  ];

  const handleFinish = () => {
    if (goal && mode) onComplete(goal, mode);
  };

  return (
    <div className="max-w-4xl mx-auto w-full p-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-white mb-2">Holistic Fitness Agent</h1>
        <p className="text-gray-400">Initialize your physiological parameters.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Step 1: Goal */}
        <div className="bg-surface p-6 rounded-2xl border border-white/5">
          <h2 className="text-xl font-bold text-white mb-4">1. Select Primary Adaptation</h2>
          <div className="grid grid-cols-1 gap-3">
            {goals.map((g) => (
              <button
                key={g.id}
                onClick={() => setGoal(g.id as TrainingGoal)}
                className={`flex items-center p-4 rounded-xl border transition-all text-left group ${
                  goal === g.id 
                    ? 'bg-primary/20 border-primary text-white' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className={`p-2 rounded-lg mr-4 ${goal === g.id ? 'bg-primary text-white' : 'bg-surfaceHighlight group-hover:bg-white/20'}`}>
                  <g.icon size={20} />
                </div>
                <div>
                  <div className="font-semibold">{g.label}</div>
                  <div className="text-xs opacity-70">{g.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2: Mode */}
        <div className="bg-surface p-6 rounded-2xl border border-white/5 flex flex-col">
          <h2 className="text-xl font-bold text-white mb-4">2. Current Context</h2>
          <div className="flex-1 grid grid-cols-1 gap-3">
             <button
                onClick={() => setMode('travel')}
                className={`flex items-center p-4 rounded-xl border transition-all text-left ${
                  mode === 'travel' 
                    ? 'bg-accent/20 border-accent text-white' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className={`p-3 rounded-lg mr-4 ${mode === 'travel' ? 'bg-accent text-black' : 'bg-surfaceHighlight'}`}>
                  <Plane size={24} />
                </div>
                <div>
                  <div className="font-bold text-lg">Travel Mode</div>
                  <div className="text-sm opacity-70">Hotel gyms, bodyweight, & dining out.</div>
                </div>
              </button>

              <button
                onClick={() => setMode('home')}
                className={`flex items-center p-4 rounded-xl border transition-all text-left ${
                  mode === 'home' 
                    ? 'bg-green-500/20 border-green-500 text-white' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                }`}
              >
                <div className={`p-3 rounded-lg mr-4 ${mode === 'home' ? 'bg-green-500 text-black' : 'bg-surfaceHighlight'}`}>
                  <Home size={24} />
                </div>
                <div>
                  <div className="font-bold text-lg">Home Mode</div>
                  <div className="text-sm opacity-70">Local gym matching, groceries, & kitchen AI.</div>
                </div>
              </button>
          </div>

          <button
            disabled={!goal || !mode}
            onClick={handleFinish}
            className={`mt-6 w-full py-4 rounded-xl font-bold text-lg transition-all ${
                goal && mode 
                ? 'bg-white text-black hover:scale-[1.02]' 
                : 'bg-white/10 text-gray-500 cursor-not-allowed'
            }`}
          >
            Enter {mode === 'travel' ? 'Travel' : 'Lifestyle'} Hub
          </button>
        </div>
      </div>
    </div>
  );
};

export default Onboarding;
