import React, { useRef, useState } from 'react';
import { Dumbbell, AlertTriangle, CheckCircle, MapPin, Camera, Navigation, Building2 } from 'lucide-react';
import { GymDetails, HotelInfo } from '../types';
import { analyzeUploadedImage } from '../services/geminiService';

interface Props {
  hotel: HotelInfo | null;
  gym: GymDetails | null;
  selectedGym: 'hotel' | 'commercial';
  onGymSelectionChange: (type: 'hotel' | 'commercial') => void;
  onEquipmentUpdate: (newEquipment: string[]) => void;
  loading: boolean;
}

const GymPanel: React.FC<Props> = ({ hotel, gym, selectedGym, onGymSelectionChange, onEquipmentUpdate, loading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [analyzingImage, setAnalyzingImage] = useState(false);

  if (loading) {
     return (
        <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex flex-col items-center justify-center space-y-4">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-400 animate-pulse text-sm">Inspecting facilities...</p>
        </div>
    );
  }

  if (!hotel || !gym) return null;

  const activeGymData = selectedGym === 'commercial' && gym.commercialGym ? gym.commercialGym : gym.hotelGym;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzingImage(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = (reader.result as string).split(',')[1];
      const newItems = await analyzeUploadedImage(base64String);
      if (newItems.length > 0) {
        const currentEquipment = gym.hotelGym.equipment || [];
        const updated = Array.from(new Set([...currentEquipment, ...newItems]));
        onEquipmentUpdate(updated);
      }
      setAnalyzingImage(false);
    };
    reader.readAsDataURL(file);
  };

  const mapLink = activeGymData.placeId 
    ? `https://www.google.com/maps/search/?api=1&query=Google&query_place_id=${activeGymData.placeId}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${activeGymData.name} ${activeGymData.address || ''}`)}`;

  return (
    <div className="bg-surface rounded-xl p-6 border border-white/5 h-full flex flex-col">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-1">{hotel.name}</h2>
        <div className="flex items-center text-gray-400 text-sm">
          <MapPin size={14} className="mr-1" />
          <span className="truncate">{hotel.address}</span>
        </div>
      </div>

      {/* Commercial Gym Option */}
      {gym.commercialGym && (
        <div className={`rounded-lg p-4 mb-6 transition-all border ${selectedGym === 'commercial' ? 'bg-orange-500/10 border-orange-500/40' : 'bg-surfaceHighlight border-white/5'}`}>
          <div className="flex items-start mb-3">
            <AlertTriangle className={`${selectedGym === 'commercial' ? 'text-orange-500' : 'text-gray-500'} mt-1 mr-3 flex-shrink-0`} size={20} />
            <div>
              <h3 className={`${selectedGym === 'commercial' ? 'text-orange-400' : 'text-gray-300'} font-semibold text-sm`}>
                Best Commercial Option
              </h3>
              <p className="text-white font-medium text-sm mt-1">{gym.commercialGym.name}</p>
              {gym.commercialGym.address && <p className="text-gray-500 text-xs truncate max-w-[200px]">{gym.commercialGym.address}</p>}
            </div>
          </div>
          
          <div className="flex items-center justify-between gap-2 mt-2">
             {selectedGym === 'commercial' && (
                <a 
                    href={mapLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center text-xs bg-white/5 hover:bg-white/10 px-3 py-2 rounded text-gray-300 transition-colors"
                >
                    <Navigation size={12} className="mr-1.5" />
                    Maps
                </a>
             )}
            
            <button 
                onClick={() => onGymSelectionChange(selectedGym === 'commercial' ? 'hotel' : 'commercial')}
                className={`text-xs px-3 py-2 rounded font-medium transition-colors ${
                    selectedGym === 'commercial' 
                    ? 'bg-orange-500 text-white hover:bg-orange-600' 
                    : 'bg-white/10 text-gray-400 hover:bg-white/20'
                }`}
            >
                {selectedGym === 'commercial' ? 'Active' : 'Select'}
            </button>
          </div>
        </div>
      )}

      {/* Hotel Gym Card (for toggling back) */}
      {gym.commercialGym && selectedGym === 'commercial' && (
          <div className="mb-6 p-4 rounded-lg border border-white/5 bg-surfaceHighlight flex justify-between items-center">
              <div className="flex items-center text-gray-400">
                  <Building2 size={16} className="mr-2"/>
                  <span className="text-sm font-medium">Hotel Gym</span>
              </div>
              <button 
                  onClick={() => onGymSelectionChange('hotel')}
                  className="text-xs px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
              >
                  Switch Back
              </button>
          </div>
      )}

      <div className={`flex-1 overflow-hidden flex flex-col`}>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-white font-semibold flex items-center">
            <Dumbbell className="mr-2 text-primary" size={18} />
            {selectedGym === 'commercial' ? 'Commercial' : 'Hotel'} Equipment
          </h3>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className={`text-xs flex items-center bg-white/5 hover:bg-white/10 text-gray-300 px-2 py-1 rounded transition-colors ${selectedGym === 'commercial' ? 'opacity-0 pointer-events-none' : ''}`}
            disabled={analyzingImage || selectedGym === 'commercial'}
          >
             {analyzingImage ? <span className="animate-spin mr-1">↻</span> : <Camera size={14} className="mr-1" />}
             Add Photo
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*"
            onChange={handleFileUpload}
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-2">
          {(!activeGymData.equipment || activeGymData.equipment.length === 0) ? (
            <p className="text-gray-500 text-sm italic">No specific equipment detected.</p>
          ) : (
            activeGymData.equipment.map((item, idx) => (
              <div key={idx} className="flex items-center bg-surfaceHighlight p-2 rounded text-sm text-gray-300">
                <CheckCircle size={14} className="text-green-500 mr-2 flex-shrink-0" />
                {item}
              </div>
            ))
          )}
        </div>
      </div>
      
      {activeGymData.isOpenLate && (
         <div className="mt-2 text-[10px] text-green-400 bg-green-900/20 px-2 py-1 rounded text-center">
             Verified Open Late / 24hrs
         </div>
      )}
    </div>
  );
};

export default GymPanel;