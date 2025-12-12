export type TrainingGoal = 'strength' | 'hypertrophy' | 'stamina' | 'weight_loss';
export type AppMode = 'travel' | 'home';

export interface HotelInfo {
  name: string;
  address: string;
  rating: number;
  location?: {
    lat: number;
    lng: number;
  };
}

export interface GymInfo {
  name: string;
  address: string;
  rating?: number;
  equipment: string[];
  placeId?: string;
  distanceMeters?: number;
  photoCount?: number;
  isOpenLate?: boolean;
  score?: number;
}

export interface GymDetails {
  status: 'analyzing' | 'good' | 'poor' | 'unknown';
  reasoning: string;
  
  // Structured data for toggling
  hotelGym: GymInfo;
  commercialGym?: GymInfo; // The best alternative selected deterministically
}

export interface WorkoutDay {
  day: number;
  focus: string; 
  exercises: {
    name: string;
    sets: string;
    reps: string;
    notes: string;
  }[];
}

export interface Restaurant {
  name: string;
  cuisine: string;
  rating: string;
  reason: string;
  address?: string;
  placeId?: string;
}

export interface GroceryItem {
  category: string;
  items: string[];
  seasonalNote?: string;
}

export interface FridgeRecipe {
  name: string;
  ingredients: string[];
  instructions: string[];
  macroFocus: string;
}

export interface AppState {
  step: 'onboarding' | 'input' | 'analyzing' | 'dashboard';
  mode: AppMode;
  goal: TrainingGoal;
  
  // Location Data
  locationInput: string;
  hotelInfo: HotelInfo | null;
  
  // Fitness Data
  gymDetails: GymDetails | null;
  workoutPlan: WorkoutDay[];
  
  // Nutrition Data
  restaurants: Restaurant[];
  restaurantError: string | null;
  groceryList: GroceryItem[];
  fridgeRecipe: FridgeRecipe | null;
  
  // Progressive Loading State
  isLoadingGym: boolean;
  isLoadingWorkout: boolean;
  isLoadingFood: boolean;

  loadingMessage: string;
  error: string | null;
  selectedGym: 'hotel' | 'commercial' | 'home_match'; 
}