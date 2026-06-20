import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  AlertTriangle, 
  CheckCircle, 
  Info,
  CloudRain,
  Sun,
  Snowflake,
  Cloud,
  Car
} from 'lucide-react';
import { getPrediction } from '../utils/predict';
import type { PredictionResult } from '../utils/predict';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

interface PlannerProps {
  selectedLocation: { lat: number; lng: number } | null;
}

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const Planner: React.FC<PlannerProps> = ({ selectedLocation }) => {
  const [dateStr, setDateStr] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [timeStr, setTimeStr] = useState('10:00');
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    if (selectedLocation) {
      handleAnalyze();
    } else {
      setPrediction(null);
    }
  }, [selectedLocation, dateStr, timeStr]);

  const handleAnalyze = () => {
    if (!selectedLocation) return;
    
    setIsAnalyzing(true);
    
    // Simulate network request/analysis delay for polish
    setTimeout(() => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const [hours, minutes] = timeStr.split(':').map(Number);
      
      const date = new Date(year, month - 1, day, hours, minutes);
      const result = getPrediction(selectedLocation.lat, selectedLocation.lng, date);
      
      setPrediction(result);
      setIsAnalyzing(false);
    }, 800);
  };

  const WeatherIcon = () => {
    if (!prediction) return null;
    switch (prediction.weather.condition) {
      case 'Rain': return <CloudRain className="text-blue-500" />;
      case 'Snow': return <Snowflake className="text-blue-200" />;
      case 'Cloudy': return <Cloud className="text-gray-400" />;
      default: return <Sun className="text-autobahn-yellow" />;
    }
  };

  const StatusIcon = () => {
    if (!prediction) return null;
    switch (prediction.status) {
      case 'Optimal': return <CheckCircle className="text-green-500 w-6 h-6" />;
      case 'Suboptimal': return <Info className="text-autobahn-yellow w-6 h-6" />;
      case 'Not Recommended': return <AlertTriangle className="text-red-500 w-6 h-6" />;
    }
  };

  return (
    <div className="absolute top-4 left-4 w-96 max-w-[calc(100vw-32px)] flex flex-col gap-4 z-10">
      
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-6 text-autobahn-dark"
      >
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-autobahn-blue flex items-center justify-center text-white font-bold text-xl shadow-lg">
            A
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Autobahn Traffic</h1>
            <p className="text-sm text-gray-500 font-medium">Construction Intelligence</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-autobahn-blue" />
              Location
            </label>
            <div className={cn(
              "p-3 rounded-xl border border-gray-200 bg-gray-50/50 text-sm transition-all",
              !selectedLocation && "text-gray-400 italic border-dashed border-gray-300"
            )}>
              {selectedLocation 
                ? `${selectedLocation.lat.toFixed(4)}° N, ${selectedLocation.lng.toFixed(4)}° E`
                : "Click on the map to pinpoint a location"
              }
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-autobahn-blue" />
                Date
              </label>
              <input 
                type="date" 
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white/50 text-sm focus:ring-2 focus:ring-autobahn-blue focus:outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-2">
                <Clock className="w-4 h-4 text-autobahn-blue" />
                Time
              </label>
              <input 
                type="time" 
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-gray-200 bg-white/50 text-sm focus:ring-2 focus:ring-autobahn-blue focus:outline-none transition-all"
              />
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass p-4 flex items-center justify-center gap-3 text-autobahn-blue font-medium"
          >
            <div className="w-5 h-5 border-2 border-autobahn-blue border-t-transparent rounded-full animate-spin" />
            Analyzing historical data...
          </motion.div>
        )}

        {prediction && !isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="glass overflow-hidden"
          >
            <div className={cn(
              "p-4 border-b text-white flex items-center gap-3",
              prediction.status === 'Optimal' ? "bg-green-600/90" :
              prediction.status === 'Suboptimal' ? "bg-autobahn-yellow/90" :
              "bg-red-600/90"
            )}>
              <StatusIcon />
              <div className="flex-1">
                <h3 className="font-bold text-lg">{prediction.status}</h3>
                <div className="text-xs opacity-90 font-medium">Confidence Score: {prediction.score}/100</div>
              </div>
            </div>

            <div className="p-5 space-y-5 bg-white/40">
              
              <div className="flex gap-4">
                <div className="flex-1 bg-white/60 p-3 rounded-xl border border-white/50 flex flex-col items-center justify-center text-center">
                  <WeatherIcon />
                  <span className="text-sm font-bold text-gray-800 mt-1">{prediction.weather.condition}</span>
                  <span className="text-xs text-gray-500">{prediction.weather.temp}°C</span>
                </div>
                <div className="flex-1 bg-white/60 p-3 rounded-xl border border-white/50 flex flex-col items-center justify-center text-center">
                  <Car className={cn(
                    "w-6 h-6",
                    prediction.trafficVolume === 'Low' ? "text-green-500" :
                    prediction.trafficVolume === 'Medium' ? "text-autobahn-yellow" :
                    "text-red-500"
                  )} />
                  <span className="text-sm font-bold text-gray-800 mt-1">{prediction.trafficVolume}</span>
                  <span className="text-xs text-gray-500">Traffic</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Analysis Feedback</h4>
                <ul className="space-y-2">
                  {prediction.reasoning.map((reason, idx) => (
                    <motion.li 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.1 }}
                      key={idx} 
                      className="text-sm text-gray-700 bg-white/50 p-2.5 rounded-lg border border-white flex items-start gap-2"
                    >
                      <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-autobahn-blue shrink-0" />
                      {reason}
                    </motion.li>
                  ))}
                </ul>
              </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default Planner;
