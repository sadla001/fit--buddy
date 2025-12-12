import React, { useRef, useState } from 'react';
import { GroceryItem, FridgeRecipe, TrainingGoal } from '../types';
import { ShoppingBasket, ChefHat, Camera, Leaf } from 'lucide-react';
import { analyzeFridgeAndCook } from '../services/geminiService';

interface Props {
  groceries: GroceryItem[];
  recipe: FridgeRecipe | null;
  goal: TrainingGoal;
  onRecipeUpdate: (recipe: FridgeRecipe) => void;
  loading: boolean;
}

const SmartKitchen: React.FC<Props> = ({ groceries, recipe, goal, onRecipeUpdate, loading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);

  if (loading) {
    return (
        <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex flex-col items-center justify-center space-y-4">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 animate-pulse text-sm">Analyzing local produce...</p>
        </div>
    );
  }

  const handleScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setScanning(true);
      
      const reader = new FileReader();
      reader.onloadend = async () => {
          const base64 = (reader.result as string).split(',')[1];
          const newRecipe = await analyzeFridgeAndCook(base64, goal);
          if (newRecipe) onRecipeUpdate(newRecipe);
          setScanning(false);
      };
      reader.readAsDataURL(file);
  };

  return (
    <div className="bg-surface rounded-xl border border-white/5 h-full flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-white/5 bg-gradient-to-r from-surface to-surfaceHighlight">
            <h2 className="text-xl font-bold text-white flex items-center">
                <ChefHat className="mr-2 text-green-500" size={20} />
                Smart Kitchen
            </h2>
            <p className="text-xs text-gray-400 mt-1">Optimized for {goal} adaptation</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
            
            {/* Section 1: Seasonal Groceries */}
            <div>
                <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center">
                    <ShoppingBasket size={14} className="mr-2" />
                    Seasonal Grocery Intelligence
                </h3>
                {(!groceries || groceries.length === 0) ? (
                    <div className="text-gray-500 text-xs italic">No grocery data available.</div>
                ) : (
                    <div className="space-y-3">
                        {groceries.map((cat, i) => (
                            <div key={i} className="bg-white/5 rounded-lg p-3">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-green-400 text-sm font-medium">{cat.category}</span>
                                    {cat.seasonalNote && <span className="text-[10px] bg-green-900/30 text-green-300 px-2 py-0.5 rounded-full flex items-center"><Leaf size={8} className="mr-1"/> Seasonal</span>}
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {(cat.items || []).map((item, j) => (
                                        <span key={j} className="text-xs bg-black/40 text-gray-300 px-2 py-1 rounded border border-white/5">{item}</span>
                                    ))}
                                </div>
                                {cat.seasonalNote && <p className="text-[10px] text-gray-500 mt-2 italic">"{cat.seasonalNote}"</p>}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Section 2: Fridge Scanner */}
            <div className="border-t border-white/5 pt-6">
                <div className="flex justify-between items-center mb-4">
                     <h3 className="text-sm font-semibold text-gray-300 flex items-center">
                        <Camera size={14} className="mr-2" />
                        Fridge Recipe Generator
                    </h3>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs bg-primary/20 hover:bg-primary/30 text-primary px-3 py-1.5 rounded transition-colors"
                        disabled={scanning}
                    >
                        {scanning ? 'Analyzing...' : 'Scan Fridge'}
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleScan} />
                </div>

                {recipe ? (
                    <div className="bg-surfaceHighlight rounded-xl p-4 border border-white/10">
                        <h4 className="text-white font-bold mb-1">{recipe.name}</h4>
                        <p className="text-xs text-primary mb-3">{recipe.macroFocus}</p>
                        
                        <div className="space-y-4">
                            <div>
                                <h5 className="text-[10px] uppercase text-gray-500 font-bold mb-1">Ingredients</h5>
                                <div className="flex flex-wrap gap-1">
                                    {(recipe.ingredients || []).map((ing, i) => (
                                        <span key={i} className="text-xs text-gray-300 bg-white/5 px-1.5 py-0.5 rounded">{ing}</span>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <h5 className="text-[10px] uppercase text-gray-500 font-bold mb-1">Execution</h5>
                                <ul className="list-decimal pl-4 space-y-1">
                                    {(recipe.instructions || []).map((step, i) => (
                                        <li key={i} className="text-xs text-gray-400">{step}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="text-center py-6 border-2 border-dashed border-white/5 rounded-xl">
                        <p className="text-gray-600 text-xs">Upload a photo of your ingredients to generate a goal-aligned meal.</p>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
};

export default SmartKitchen;