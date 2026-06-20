import { getDay, getHours } from 'date-fns';

export interface PredictionResult {
  score: number; // 0-100, where 100 is perfect for construction
  status: 'Optimal' | 'Suboptimal' | 'Not Recommended';
  reasoning: string[];
  weather: {
    condition: 'Clear' | 'Rain' | 'Snow' | 'Cloudy';
    temp: number;
  };
  trafficVolume: 'Low' | 'Medium' | 'High' | 'Severe';
}

export const getPrediction = (
  lat: number,
  lng: number,
  date: Date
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

  // Weather logic (mock pseudo-random based on date/location)
  const pseudoRandom = (lat + lng + date.getTime()) % 100;
  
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

  // Cap score
  score = Math.max(0, Math.min(100, score));

  let status: PredictionResult['status'] = 'Optimal';
  if (score < 50) status = 'Not Recommended';
  else if (score < 75) status = 'Suboptimal';

  return {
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
