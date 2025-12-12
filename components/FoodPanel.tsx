import React from 'react';
import { Restaurant } from '../types';
import { Utensils, Star, Navigation, AlertCircle } from 'lucide-react';

interface Props {
  restaurants: Restaurant[];
  loading: boolean;
  error?: string | null;
}

const FoodPanel: React.FC<Props> = ({ restaurants, loading, error }) => {
  if (loading) {
    return (
        <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex flex-col items-center justify-center space-y-4">
          <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 animate-pulse text-sm">Scouting fuel...</p>
        </div>
    );
  }

  if (error) {
      return (
        <div className="bg-surface rounded-xl border border-white/5 h-full p-6 flex flex-col items-center justify-center text-center">
            <AlertCircle size={32} className="text-red-400 mb-3" />
            <p className="text-white font-semibold mb-1">Unavailable</p>
            <p className="text-gray-500 text-xs">{error}</p>
        </div>
      );
  }

  return (
    <div className="bg-surface rounded-xl border border-white/5 h-full flex flex-col">
       <div className="p-6 border-b border-white/5">
        <h2 className="text-xl font-bold text-white flex items-center">
          <Utensils className="mr-2 text-green-500" size={20} />
          Fuel Stations
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {(!restaurants || restaurants.length === 0) ? (
           <div className="text-center text-gray-500 py-10">No restaurants found yet.</div>
        ) : (
          restaurants.map((place, idx) => (
            <div key={idx} className="bg-surfaceHighlight rounded-lg p-4 border border-white/5 hover:border-green-500/30 transition-all">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-white truncate pr-2">{place.name}</h3>
                <span className="flex items-center text-xs text-yellow-500 font-bold bg-yellow-500/10 px-2 py-0.5 rounded-full">
                  <Star size={10} className="mr-1 fill-current" />
                  {place.rating}
                </span>
              </div>
              <p className="text-xs text-gray-400 mb-2 uppercase tracking-wide font-semibold">{place.cuisine}</p>
              <p className="text-sm text-gray-300 mb-3 leading-relaxed">
                {place.reason}
              </p>
              {place.address && (
                  <div className="flex items-center text-xs text-gray-500 pt-2 border-t border-white/5">
                      <Navigation size={12} className="mr-1" />
                      <span className="truncate">{place.address}</span>
                  </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default FoodPanel;