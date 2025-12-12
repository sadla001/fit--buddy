import React, { useState } from 'react';
import { AppState, TrainingGoal, AppMode, GymDetails, GymInfo } from './types';
import { analyzeHotelGym, findHealthyRestaurants, generateWorkoutPlan, findPerfectHomeGym, generateGroceryList } from './services/geminiService';
import GymPanel from './components/GymPanel';
import WorkoutPanel from './components/WorkoutPanel';
import FoodPanel from './components/FoodPanel';
import SmartKitchen from './components/SmartKitchen';
import Onboarding from './components/Onboarding';
import { Search, Plane, Home, ArrowLeft, MapPin, CheckCircle } from 'lucide-react';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    step: 'onboarding',
    mode: 'travel',
    goal: 'strength',
    locationInput: '',
    hotelInfo: null,
    gymDetails: null,
    workoutPlan: [],
    restaurants: [],
    restaurantError: null,
    groceryList: [],
    fridgeRecipe: null,
    loadingMessage: '',
    error: null,
    selectedGym: 'hotel',
    isLoadingGym: false,
    isLoadingWorkout: false,
    isLoadingFood: false,
  });

  const handleOnboardingComplete = (goal: TrainingGoal, mode: AppMode) => {
      setState(prev => ({ ...prev, goal, mode, step: 'input' }));
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state.locationInput) return;

    // 1. Enter Dashboard immediately with progressive loading states
    setState(prev => ({ 
        ...prev, 
        step: 'dashboard', 
        error: null, 
        isLoadingGym: true, 
        isLoadingWorkout: true, 
        isLoadingFood: true,
        // Reset data for new search
        gymDetails: null,
        workoutPlan: [],
        restaurants: [],
        restaurantError: null,
        groceryList: [],
        fridgeRecipe: null,
        hotelInfo: null
    }));

    // 2. Parallel Async Chains

    // --- CHAIN A: Fitness (Gym -> Workout) ---
    const processFitness = async () => {
        try {
            let gymDetails: GymDetails;
            let activeGymType: 'hotel' | 'commercial' | 'home_match';
            let activeGym: GymInfo;

            // Step 1: Get Gym
            if (state.mode === 'travel') {
                const result = await analyzeHotelGym(state.locationInput, state.goal);
                gymDetails = result.gym;
                
                // Heuristic: If hotel gym score is low AND we have a commercial option, default to commercial
                const preferCommercial = (gymDetails.hotelGym.score || 0) < 30 && !!gymDetails.commercialGym;
                activeGymType = preferCommercial ? 'commercial' : 'hotel';
                activeGym = activeGymType === 'commercial' ? gymDetails.commercialGym! : gymDetails.hotelGym;
                
                setState(prev => ({ 
                    ...prev, 
                    hotelInfo: result.hotel, 
                    gymDetails: gymDetails, 
                    selectedGym: activeGymType as any,
                    isLoadingGym: false // Gym loaded
                }));
            } else {
                gymDetails = await findPerfectHomeGym(state.locationInput, state.goal);
                activeGymType = 'home_match';
                activeGym = gymDetails.hotelGym; // In home mode, 'hotelGym' field holds the main gym

                setState(prev => ({
                    ...prev,
                    gymDetails: gymDetails,
                    selectedGym: 'home_match',
                    isLoadingGym: false // Gym loaded
                }));
            }

            // Step 2: Generate Workout (Immediately after gym)
            // Ensure we pass the equipment of the ACTIVE gym
            const plan = await generateWorkoutPlan(
                state.mode === 'travel' ? 3 : 7,
                activeGym.equipment || [],
                gymDetails.status,
                activeGym.name,
                state.goal
            );

            setState(prev => ({ ...prev, workoutPlan: plan, isLoadingWorkout: false })); // Workout loaded

        } catch (err) {
            console.error(err);
            setState(prev => ({ 
                ...prev, 
                error: 'Failed to retrieve fitness data.', 
                isLoadingGym: false, 
                isLoadingWorkout: false 
            }));
        }
    };

    // --- CHAIN B: Nutrition (Independent) ---
    const processNutrition = async () => {
        try {
            if (state.mode === 'travel') {
                 const result = await findHealthyRestaurants(state.locationInput, state.goal);
                 setState(prev => ({ 
                     ...prev, 
                     restaurants: result.restaurants, 
                     restaurantError: result.error || null,
                     isLoadingFood: false // Food loaded
                 }));
            } else {
                 const groceries = await generateGroceryList(state.locationInput, state.goal);
                 setState(prev => ({ ...prev, groceryList: groceries, isLoadingFood: false }));
            }
        } catch (err) {
            console.error(err);
            setState(prev => ({ ...prev, restaurantError: "Failed to load nutrition info.", isLoadingFood: false }));
        }
    };

    processFitness();
    processNutrition();
  };

  const updateEquipment = async (newEquipment: string[]) => {
      if (!state.gymDetails) return;
      
      // We need to update the specific gym being modified (Hotel Gym usually for uploads)
      const updatedHotelGym = { ...state.gymDetails.hotelGym, equipment: newEquipment };
      const updatedGymDetails = { ...state.gymDetails, hotelGym: updatedHotelGym };
      
      setState(prev => ({ ...prev, gymDetails: updatedGymDetails, isLoadingWorkout: true }));
      
      // Regenerate plan
      const newPlan = await generateWorkoutPlan(
          state.mode === 'travel' ? 3 : 7, 
          newEquipment, 
          state.gymDetails.status, 
          updatedHotelGym.name,
          state.goal
      );
      setState(prev => ({ ...prev, workoutPlan: newPlan, isLoadingWorkout: false }));
  };

  const toggleGymLocation = async (type: 'hotel' | 'commercial') => {
      if (!state.gymDetails || state.mode !== 'travel') return;
      if (type === state.selectedGym) return; 

      // 1. Set Loading State Immediately
      setState(prev => ({ ...prev, selectedGym: type, isLoadingWorkout: true }));

      // 2. Select the correct GymInfo
      const activeGym = type === 'commercial' ? state.gymDetails.commercialGym : state.gymDetails.hotelGym;
      
      if (!activeGym) {
          // Safety fallback
          setState(prev => ({ ...prev, isLoadingWorkout: false }));
          return;
      }

      // 3. Generate Plan
      const newPlan = await generateWorkoutPlan(
          3, 
          activeGym.equipment || [], 
          type === 'commercial' ? 'good' : state.gymDetails.status, // Commercial implies 'good' usually
          activeGym.name,
          state.goal
      );

      // 4. Update State
      setState(prev => ({ ...prev, workoutPlan: newPlan, isLoadingWorkout: false }));
  };

  if (state.step === 'onboarding') {
      return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  return (
    <div className="min-h-screen bg-background text-gray-200 font-sans p-4 md:p-8 flex flex-col">
      
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-500">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight flex items-center">
            {state.mode === 'travel' ? <Plane className="mr-3 text-accent" /> : <Home className="mr-3 text-green-500" />}
            {state.mode === 'travel' ? 'TRIP ITINERARY' : 'LIFESTYLE HUB'}
          </h1>
          <p className="text-gray-500 text-sm flex items-center mt-1">
             Goal: <span className="text-white font-mono ml-1 uppercase bg-white/10 px-2 rounded text-xs">{state.goal.replace('_', ' ')}</span>
          </p>
        </div>
        
        {state.step !== 'input' && (
             <button 
             onClick={() => setState(prev => ({ ...prev, step: 'onboarding', workoutPlan: [], restaurants: [] }))}
             className="text-sm flex items-center text-gray-400 hover:text-white transition-colors"
           >
             <ArrowLeft size={14} className="mr-1"/> Restart
           </button>
        )}
      </header>

      {/* Input View */}
      {state.step === 'input' && (
        <div className="flex-1 flex flex-col items-center justify-center max-w-xl mx-auto w-full">
           <form onSubmit={handleSearch} className="w-full space-y-6 bg-surface p-8 rounded-2xl border border-white/5 shadow-2xl animate-in zoom-in-95 duration-300">
             <div className="space-y-2">
               <label className="text-sm font-medium text-gray-400">
                  {state.mode === 'travel' ? 'Where are you staying?' : 'What is your Home City?'}
               </label>
               <div className="relative">
                 <Search className="absolute left-4 top-3.5 text-gray-500" size={20} />
                 <input
                   type="text"
                   value={state.locationInput}
                   onChange={(e) => setState(prev => ({ ...prev, locationInput: e.target.value }))}
                   placeholder={state.mode === 'travel' ? "e.g. Hyatt Regency Austin" : "e.g. Denver, CO"}
                   className="w-full bg-background border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                   autoFocus
                 />
               </div>
             </div>
              
             {state.error && <div className="text-red-400 text-sm text-center">{state.error}</div>}

             <button
               type="submit"
               className={`w-full font-semibold py-3 rounded-xl transition-all shadow-lg active:scale-[0.98] ${state.mode === 'travel' ? 'bg-accent text-black hover:bg-yellow-500' : 'bg-green-600 text-white hover:bg-green-700'}`}
             >
               {state.mode === 'travel' ? 'Inspect Hotel & Plan Trip' : 'Build Lifestyle Protocol'}
             </button>
           </form>
        </div>
      )}

      {/* DASHBOARD: TRAVEL MODE (Strict 3-Column Layout) */}
      {state.step === 'dashboard' && state.mode === 'travel' && (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0 animate-in slide-in-from-bottom-8 duration-700">
          <div className="lg:col-span-3 h-full min-h-[400px]">
            <GymPanel 
              hotel={state.hotelInfo} 
              gym={state.gymDetails} 
              selectedGym={state.selectedGym as any}
              onGymSelectionChange={toggleGymLocation}
              onEquipmentUpdate={updateEquipment}
              loading={state.isLoadingGym}
            />
          </div>
          <div className="lg:col-span-6 h-full min-h-[500px]">
             <WorkoutPanel plan={state.workoutPlan} loading={state.isLoadingWorkout} />
          </div>
          <div className="lg:col-span-3 h-full min-h-[400px]">
             <FoodPanel 
                restaurants={state.restaurants} 
                loading={state.isLoadingFood} 
                error={state.restaurantError} 
             />
          </div>
        </div>
      )}

      {/* DASHBOARD: HOME MODE (Strict 2-Column Layout) */}
      {state.step === 'dashboard' && state.mode === 'home' && (
        <div className="flex-1 flex flex-col gap-6 animate-in slide-in-from-bottom-8 duration-700">
            {/* Header: Selected Home Gym */}
            <div className="w-full bg-surface rounded-xl p-6 border border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                {state.isLoadingGym ? (
                    <div className="flex items-center space-x-4">
                         <div className="w-6 h-6 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                         <p className="text-gray-400 animate-pulse text-sm">Locating optimal training facility...</p>
                    </div>
                ) : (
                    state.gymDetails && (
                    <>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h2 className="text-xl font-bold text-white">{state.gymDetails.hotelGym.name}</h2>
                                <span className="bg-green-500/20 text-green-400 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide border border-green-500/30">Primary Gym</span>
                            </div>
                            <div className="flex items-center text-gray-400 text-sm mb-2">
                                <MapPin size={14} className="mr-1" />
                                {state.gymDetails.hotelGym.address || state.locationInput}
                            </div>
                            <p className="text-sm text-gray-300 italic max-w-2xl">"{state.gymDetails.reasoning}"</p>
                        </div>
                        <div className="flex flex-wrap gap-2 max-w-md justify-end">
                            {(state.gymDetails.hotelGym.equipment || []).slice(0, 6).map((item, i) => (
                                <span key={i} className="text-xs bg-surfaceHighlight border border-white/5 px-2 py-1 rounded text-gray-400 flex items-center">
                                    <CheckCircle size={10} className="mr-1 text-green-500" /> {item}
                                </span>
                            ))}
                        </div>
                    </>
                    )
                )}
            </div>

            {/* Content: Workout & Kitchen */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[500px]">
                <WorkoutPanel plan={state.workoutPlan} loading={state.isLoadingWorkout} />
                <SmartKitchen 
                    groceries={state.groceryList} 
                    recipe={state.fridgeRecipe} 
                    goal={state.goal} 
                    onRecipeUpdate={(r) => setState(prev => ({...prev, fridgeRecipe: r}))} 
                    loading={state.isLoadingFood}
                />
            </div>
        </div>
      )}

    </div>
  );
};

export default App;