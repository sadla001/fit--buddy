import { GoogleGenAI } from "@google/genai";
import { GymDetails, GymInfo, HotelInfo, Restaurant, WorkoutDay, GroceryItem, FridgeRecipe, TrainingGoal } from "../types";
import { KNOWLEDGE_BASE } from "./knowledgeBase";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- CONSTANTS FOR DETERMINISTIC LOGIC ---

const GOAL_KEYWORDS: Record<TrainingGoal, string[]> = {
  strength: ['barbell', 'squat rack', 'power rack', 'deadlift', 'platform', 'plates', 'bench press'],
  hypertrophy: ['cable', 'machine', 'dumbbell', 'leg press', 'smith machine', 'hammer strength'],
  stamina: ['treadmill', 'elliptical', 'rower', 'bike', 'pool', 'track'],
  weight_loss: ['kettlebell', 'trx', 'cardio', 'circuit', 'dumbbell', 'rower']
};

interface GymCandidate {
  name: string;
  address: string;
  rating: number;
  reviewCount: number;
  distanceMeters: number;
  equipment: string[];
  placeId?: string;
  isHotelGym: boolean;
  photoCount?: number;
  isOpenLate?: boolean;
}

// --- HELPER FUNCTIONS ---

const extractJson = (text: string) => {
  try {
    const match = text.match(/```json\n([\s\S]*?)\n```/);
    if (match && match[1]) {
      return JSON.parse(match[1]);
    }
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      return JSON.parse(text.substring(start, end + 1));
    }
    const startArr = text.indexOf('[');
    const endArr = text.lastIndexOf(']');
    if (startArr !== -1 && endArr !== -1) {
        return JSON.parse(text.substring(startArr, endArr + 1));
    }
    return null;
  } catch (e) {
    console.error("Failed to parse JSON", e);
    return null;
  }
};

const getStorageKey = (location: string, goal: string) => `tfb_gym_v3_${btoa(location.trim().toLowerCase())}_${goal}`;

const loadGymFromCache = (location: string, goal: string): { hotel: HotelInfo, gym: GymDetails } | null => {
  try {
    const cached = localStorage.getItem(getStorageKey(location, goal));
    if (cached) {
      console.debug("GYM_PERSISTED: Loaded from cache");
      return JSON.parse(cached);
    }
  } catch (e) { console.error("Cache load failed", e); }
  return null;
};

const saveGymToCache = (location: string, goal: string, data: { hotel: HotelInfo, gym: GymDetails }) => {
  try {
    localStorage.setItem(getStorageKey(location, goal), JSON.stringify(data));
    console.debug("GYM_PERSISTED: Saved to cache", data.gym.hotelGym?.placeId);
  } catch (e) { console.error("Cache save failed", e); }
};

const computeGymScore = (candidate: GymCandidate, goal: TrainingGoal): number => {
  let score = 0;

  // 1. Rating (Max 50 pts)
  score += (candidate.rating || 0) * 10;

  // 2. Distance Penalty (-1 pt per 100m, capped at -30)
  const distancePenalty = Math.min(30, Math.floor((candidate.distanceMeters || 0) / 100));
  score -= distancePenalty;

  // 3. Equipment Match (Max 50 pts)
  const keywords = GOAL_KEYWORDS[goal];
  let matches = 0;
  (candidate.equipment || []).forEach(eq => {
    if (keywords.some(k => eq.toLowerCase().includes(k.toLowerCase()))) matches++;
  });
  score += Math.min(50, matches * 5);

  // 4. Hotel Gym Bonus (Convenience)
  if (candidate.isHotelGym) {
    score += 15;
  }

  // 5. Review Count Confidence (Max 10 pts)
  if ((candidate.reviewCount || 0) > 100) score += 10;
  else if ((candidate.reviewCount || 0) > 20) score += 5;

  // 6. Photo Evidence (Max 5 pts)
  score += Math.min(5, Math.floor((candidate.photoCount || 0) / 10));

  // 7. Hours (Open Late/24h)
  if (candidate.isOpenLate) score += 10;

  return Math.round(score);
};

// --- SHARED FUNCTIONS ---

export const analyzeUploadedImage = async (base64Image: string): Promise<string[]> => {
    const prompt = `
    Analyze this image of a fitness facility or food item.
    If it's a gym: List every piece of gym equipment.
    If it's a fridge/pantry: List visible ingredients.
    Return ONLY a JSON array of strings.
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    { inlineData: { mimeType: "image/jpeg", data: base64Image } },
                    { text: prompt }
                ]
            }
        });
        const json = extractJson(response.text);
        return Array.isArray(json) ? json : [];
    } catch (e) {
        return [];
    }
}

// --- TRAVEL MODE FUNCTIONS ---

export const analyzeHotelGym = async (locationInput: string, goal: TrainingGoal): Promise<{ hotel: HotelInfo, gym: GymDetails }> => {
  // 1. Check Persistence
  const cached = loadGymFromCache(locationInput, goal);
  if (cached) return cached;

  console.debug("GYM_SEARCH_STARTED", locationInput);

  const prompt = `
  ${KNOWLEDGE_BASE}
  
  TASK: Analyze fitness options for a user staying at "${locationInput}" with goal: "${goal.toUpperCase()}".
  
  STEPS:
  1. Identify the hotel details.
  2. Identify the Hotel Gym.
  3. Search for 3 nearby Top-Rated Commercial Gyms suitable for ${goal}.
  4. For each gym (hotel + commercial), estimate:
     - Distance from hotel (meters).
     - Equipment list (be specific).
     - Rating & Review count.
     - Is it open late/24h?
     - Number of photos available (estimate).
  
  CRITICAL OUTPUT FORMAT:
  Return a SINGLE JSON object:
  {
    "hotel": { "name": "String", "address": "String", "rating": Number },
    "hotelGym": {
        "name": "Hotel Gym",
        "equipment": ["Item 1", "Item 2"],
        "photoCount": Number,
        "isOpenLate": Boolean,
        "rating": Number
    },
    "candidates": [
      {
        "name": "Commercial Gym Name",
        "address": "String", 
        "rating": Number (0-5),
        "reviewCount": Number,
        "distanceMeters": Number,
        "equipment": ["Item 1", "Item 2"],
        "isHotelGym": false,
        "placeId": "String (optional, or construct consistent ID)",
        "photoCount": Number,
        "isOpenLate": Boolean
      }
    ]
  }
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { 
          tools: [{ googleSearch: {} }, { googleMaps: {} }],
          thinkingConfig: { thinkingBudget: 1024 }
      }
    });

    const data = extractJson(response.text);
    if (!data || !data.hotel || !data.hotelGym || !Array.isArray(data.candidates)) {
        throw new Error("Invalid structure from AI");
    }

    const hotel = data.hotel as HotelInfo;
    const hotelGymRaw = data.hotelGym as GymCandidate;
    const candidates = data.candidates as GymCandidate[];

    // Process Hotel Gym
    const hotelGymInfo: GymInfo = {
        name: "Hotel Gym",
        address: hotel.address,
        rating: hotelGymRaw.rating || hotel.rating,
        equipment: hotelGymRaw.equipment || [],
        placeId: "hotel_gym_id",
        distanceMeters: 0,
        photoCount: hotelGymRaw.photoCount,
        isOpenLate: hotelGymRaw.isOpenLate,
        score: 0 // Base score, we focus on commercial comparison usually
    };
    hotelGymInfo.score = computeGymScore({...hotelGymRaw, isHotelGym: true, distanceMeters: 0}, goal);

    // Process Commercial Candidates
    const scoredCandidates = candidates.map(c => ({
        ...c,
        score: computeGymScore(c, goal),
        placeId: c.placeId || btoa(c.name + c.address).substring(0, 20)
    }));

    // Sort: Score DESC, then Lexical ID ASC (Deterministic tie-breaker)
    scoredCandidates.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (a.placeId || "").localeCompare(b.placeId || "");
    });

    const bestCommercial = scoredCandidates[0];
    
    // Construct Result
    let commercialGymInfo: GymInfo | undefined = undefined;
    if (bestCommercial) {
        commercialGymInfo = {
            name: bestCommercial.name,
            address: bestCommercial.address,
            rating: bestCommercial.rating,
            equipment: bestCommercial.equipment || [],
            placeId: bestCommercial.placeId,
            distanceMeters: bestCommercial.distanceMeters,
            photoCount: bestCommercial.photoCount,
            isOpenLate: bestCommercial.isOpenLate,
            score: bestCommercial.score
        };
    }

    console.debug("GYM_SEARCH_RESULT", { hotelScore: hotelGymInfo.score, commercialScore: commercialGymInfo?.score });

    const gymDetails: GymDetails = {
        status: (hotelGymInfo.score || 0) > 40 ? 'good' : 'poor',
        reasoning: bestCommercial 
            ? `Best commercial option: ${bestCommercial.name} (Score: ${bestCommercial.score}).` 
            : "No commercial gyms found.",
        hotelGym: hotelGymInfo,
        commercialGym: commercialGymInfo
    };

    const result = { hotel, gym: gymDetails };
    saveGymToCache(locationInput, goal, result);
    return result;

  } catch (error) {
    console.error("Gym Analysis Failed", error);
    // Return safe default
    return {
      hotel: { name: locationInput, address: "Unknown", rating: 0 },
      gym: { 
          status: 'unknown', 
          reasoning: "Analysis failed.",
          hotelGym: { name: "Hotel Gym", address: "Unknown", equipment: [], score: 0 }
      }
    };
  }
};

// --- HOME MODE FUNCTIONS ---

export const findPerfectHomeGym = async (city: string, goal: TrainingGoal): Promise<GymDetails> => {
    const cached = loadGymFromCache(city, goal);
    if (cached) return cached.gym;

    const prompt = `
    ${KNOWLEDGE_BASE}
    TASK: Find 4 Gym Candidates in ${city} for goal: ${goal.toUpperCase()}.
    Return JSON format: { "candidates": [...] } with same fields as above.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: { tools: [{ googleSearch: {} }, { googleMaps: {} }] }
        });
        const data = extractJson(response.text);
        if (!data || !data.candidates) throw new Error("No candidates");

        const candidates = data.candidates as GymCandidate[];
        const scored = candidates.map(c => ({...c, score: computeGymScore({...c, isHotelGym: false}, goal)}));
        
        scored.sort((a, b) => b.score! - a.score! || (a.placeId||"").localeCompare(b.placeId||""));
        const best = scored[0];

        const bestInfo: GymInfo = {
             name: best.name,
             address: best.address,
             rating: best.rating,
             equipment: best.equipment || [],
             placeId: best.placeId,
             distanceMeters: best.distanceMeters,
             photoCount: best.photoCount,
             isOpenLate: best.isOpenLate,
             score: best.score
        };

        const result: GymDetails = {
             status: 'good',
             reasoning: `Best match for ${goal} (Score: ${best.score}).`,
             hotelGym: bestInfo, // In home mode, we just use the main slot
             commercialGym: undefined
        };

        saveGymToCache(city, goal, { hotel: { name: city, address: city, rating: 0 }, gym: result });
        return result;
    } catch (e) {
        return { 
            status: 'unknown', 
            reasoning: "Search failed", 
            hotelGym: { name: "Unknown", address: "", equipment: [] }
        };
    }
}

export const generateGroceryList = async (city: string, goal: TrainingGoal): Promise<GroceryItem[]> => {
    const prompt = `
    ${KNOWLEDGE_BASE}
    TASK: Generate a grocery list for a user in ${city} (consider current season) with goal: ${goal}.
    Output JSON Array: [{ "category": "Proteins", "items": ["Item"], "seasonalNote": "..." }]
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return extractJson(response.text) || [];
    } catch (e) { return []; }
}

export const analyzeFridgeAndCook = async (base64Image: string, goal: TrainingGoal): Promise<FridgeRecipe | null> => {
    const prompt = `
    ${KNOWLEDGE_BASE}
    TASK: Analyze ingredients. Generate 1 recipe for ${goal}.
    Output JSON: { "name": "...", "ingredients": [], "instructions": [], "macroFocus": "..." }
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: { parts: [{ inlineData: { mimeType: "image/jpeg", data: base64Image } }, { text: prompt }] }
        });
        return extractJson(response.text);
    } catch (e) { return null; }
}

export const generateWorkoutPlan = async (days: number, equipment: string[], gymStatus: string, gymName: string, goal: TrainingGoal): Promise<WorkoutDay[]> => {
  const startTime = performance.now();
  console.debug("WORKOUT_STARTED", { gymName, equipmentCount: equipment.length });
  
  const prompt = `
  ${KNOWLEDGE_BASE}
  TASK: Create a ${days}-day workout routine for Goal: ${goal.toUpperCase()}.
  LOCATION: ${gymName}.
  EQUIPMENT: ${equipment.join(", ")}.
  
  Return JSON Array of WorkoutDay objects.
  `;
  try {
    const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: prompt });
    const result = extractJson(response.text) || [];
    
    console.debug("WORKOUT_FINISHED", { durationMs: performance.now() - startTime, daysGenerated: result.length });
    return result;
  } catch (error) { 
    console.error("WORKOUT_FAILED", error);
    return []; 
  }
};

export const findHealthyRestaurants = async (location: string, goal: TrainingGoal): Promise<{ restaurants: Restaurant[], error?: string }> => {
    console.debug("FOOD_SEARCH_STARTED", location);
    const prompt = `
    ${KNOWLEDGE_BASE}
    TASK: Find 4 restaurants near ${location} for Goal: ${goal}.
    Output JSON Array of Restaurant objects: [{ "name": "...", "cuisine": "...", "rating": "...", "reason": "...", "address": "..." }]
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: { tools: [{ googleMaps: {} }] }
        });
        
        const data = extractJson(response.text);
        
        if (Array.isArray(data) && data.length > 0) {
            console.debug("FOOD_SEARCH_RESULT", data.length);
            return { restaurants: data };
        } else {
            console.warn("FOOD_SEARCH_EMPTY");
            return { restaurants: [], error: "No matching restaurants found nearby." };
        }
    } catch (e) { 
        console.error("FOOD_SEARCH_ERROR", e);
        return { restaurants: [], error: "Unable to retrieve dining options." }; 
    }
}