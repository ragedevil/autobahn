import { getDay, getHours, addHours } from 'date-fns';

export interface PredictionResult {
  date: Date;
  score: number; // 0-100, where 100 is perfect for construction
  status: 'Optimal' | 'Suboptimal' | 'Not Recommended';
  reasoning: string[];
  weather: {
    condition: 'Clear' | 'Rain' | 'Snow' | 'Cloudy';
    temp: number;
  };
  trafficVolume: 'Low' | 'Medium' | 'High' | 'Severe';
}

export interface SearchFilters {
  weather?: 'Any' | 'Clear' | 'Rain' | 'Snow' | 'Cloudy';
  vehicleType?: 'All' | 'Cars' | 'Heavy Transport';
  scoreOperator?: 'better' | 'worse';
  targetScore?: number;
}

export const getPrediction = (
  lat: number,
  lng: number,
  date: Date,
  filters?: SearchFilters
): PredictionResult => {
  // Mock logic based on day of week and hour
  const day = getDay(date); // 0 = Sunday, 6 = Saturday
  const hour = getHours(date);

  let score = 85;
  const reasoning: string[] = [];
  let trafficVolume: PredictionResult['trafficVolume'] = 'Low';
  let weatherCondition: PredictionResult['weather']['condition'] = 'Clear';

  // Traffic logic
  if (day === 5 && hour > 13) {
    // Friday afternoon
    score -= 40;
    trafficVolume = 'Severe';
    reasoning.push("Heavy weekend commuter traffic exiting Munich towards the Alps.");
  } else if ((day === 0 || day === 6) && (hour > 8 && hour < 18)) {
    // Weekend daytime
    score -= 20;
    trafficVolume = 'High';
    reasoning.push("Elevated weekend leisure traffic on A8/A93.");
  } else if (hour >= 7 && hour <= 9) {
    score -= 30;
    trafficVolume = 'High';
    reasoning.push("Morning rush hour traffic. Avoid lane closures if possible.");
  } else if (hour >= 16 && hour <= 18) {
    score -= 30;
    trafficVolume = 'High';
    reasoning.push("Evening rush hour traffic.");
  } else if (hour < 5 || hour > 21) {
    score += 10;
    reasoning.push("Nighttime window provides minimal traffic disruption.");
  } else {
    trafficVolume = 'Medium';
    reasoning.push("Normal weekday traffic volume expected.");
  }

  // Filter adjustments
  if (filters?.vehicleType === 'Heavy Transport') {
    if (day !== 0) { // Heavy transport is banned on Sundays in Germany
      score -= 15;
      reasoning.push("Heavy transport routing active; adds complexity to construction setup.");
    } else {
      score += 5;
      reasoning.push("Heavy transport is generally banned on Sundays, easing conditions.");
    }
  }

  // Weather logic (mock pseudo-random based on date/location)
  const pseudoRandom = (lat + lng + date.getTime() / 3600000) % 100;

  if (pseudoRandom < 15) {
    weatherCondition = 'Rain';
    score -= 25;
    reasoning.push("Rain expected. Paving or marking work not recommended.");
  } else if (date.getMonth() > 10 || date.getMonth() < 3) {
    if (pseudoRandom < 30) {
      weatherCondition = 'Snow';
      score -= 50;
      reasoning.push("Snow/Ice conditions likely. Winter maintenance takes priority.");
    } else {
      weatherCondition = 'Cloudy';
    }
  }

  // Override weather based on filter if not "Any"
  // If the user filtered by weather, we only penalize if it contradicts, or we can just say the predicted weather is what they filtered for mockup purposes.
  // Actually, for mockup, let's keep the pseudo-random weather but filter the results in the search.

  // Cap score
  score = Math.max(0, Math.min(100, Math.round(score)));

  let status: PredictionResult['status'] = 'Optimal';
  if (score < 50) status = 'Not Recommended';
  else if (score < 75) status = 'Suboptimal';

  return {
    date,
    score,
    status,
    reasoning,
    weather: {
      condition: weatherCondition,
      temp: Math.floor(10 + (pseudoRandom % 15) - (date.getMonth() > 9 || date.getMonth() < 3 ? 10 : 0))
    },
    trafficVolume
  };
};

export const findBestTimeSlots = (
  lat: number,
  lng: number,
  startDate: Date,
  daysToSearch: number,
  filters: SearchFilters
): PredictionResult[] => {
  const results: PredictionResult[] = [];
  const startHour = startDate;

  const targetScore = filters.targetScore ?? 69;
  const operator = filters.scoreOperator ?? 'better';

  // check hour by hour for the next N days
  for (let i = 0; i < daysToSearch * 24; i++) {
    const checkDate = addHours(startHour, i);
    const prediction = getPrediction(lat, lng, checkDate, filters);

    // Apply score filter
    const meetsScore = operator === 'better'
      ? prediction.score > targetScore
      : prediction.score < targetScore;

    // Apply weather filter
    const meetsWeather = !filters.weather || filters.weather === 'Any' || prediction.weather.condition === filters.weather;

    if (meetsScore && meetsWeather) {
      results.push(prediction);
    }
  }

  // Sort by score if looking for better, or by worst if looking for worse
  return results.sort((a, b) => operator === 'better' ? b.score - a.score : a.score - b.score);
};
