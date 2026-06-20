import React, { useState, useEffect, useMemo } from 'react';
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
  Car,
  Search,
  SlidersHorizontal,
  Truck
} from 'lucide-react';
import { getPrediction, findBestTimeSlots } from '../utils/predict';
import type { PredictionResult, SearchFilters } from '../utils/predict';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

interface PlannerProps {
  selectedLocation: { lat: number; lng: number } | null;
}

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

const WeatherIcon = ({ condition, className }: { condition: string, className?: string }) => {
  switch (condition) {
    case 'Rain': return <CloudRain className={className || "text-blue-500"} />;
    case 'Snow': return <Snowflake className={className || "text-blue-200"} />;
    case 'Cloudy': return <Cloud className={className || "text-gray-400"} />;
    default: return <Sun className={className || "text-amber-500"} />;
  }
};

const StatusIcon = ({ status, className }: { status: string, className?: string }) => {
  switch (status) {
    case 'Optimal': return <CheckCircle className={className || "text-green-500 w-6 h-6"} />;
    case 'Suboptimal': return <Info className={className || "text-amber-500 w-6 h-6"} />;
    default: return <AlertTriangle className={className || "text-red-500 w-6 h-6"} />;
  }
};

const ResultCard = ({ prediction, isList, vehicleType }: { prediction: PredictionResult, isList?: boolean, vehicleType: string }) => (
  <div className={cn(
    "overflow-hidden transition-all",
    isList ? "border-b border-white/20 last:border-0 p-3 bg-white/20 hover:bg-white/30" : ""
  )}>
    <div className={cn(
      "flex items-center gap-3",
      !isList && "p-4 text-white border-b border-white/20",
      !isList && (prediction.status === 'Optimal' ? "bg-green-600/90" : prediction.status === 'Suboptimal' ? "bg-amber-500/90" : "bg-red-600/90")
    )}>
      {!isList && <StatusIcon status={prediction.status} />}
      <div className="flex-1 flex justify-between items-center">
        <div>
          {isList && <div className="text-sm font-bold text-gray-800">{format(prediction.date, 'EEE, MMM d • HH:mm')}</div>}
          {!isList && <h3 className="font-bold text-lg">{prediction.status}</h3>}
          <div className={cn("text-xs font-medium", isList ? "text-gray-600" : "opacity-90")}>
            Score: {prediction.score}/100
          </div>
        </div>
        {isList && (
          <div className="flex gap-2 items-center">
             <WeatherIcon condition={prediction.weather.condition} className="w-5 h-5 text-gray-700" />
             <Car className={cn("w-5 h-5", prediction.trafficVolume === 'Low' ? "text-green-600" : prediction.trafficVolume === 'Medium' ? "text-amber-600" : "text-red-600")} />
          </div>
        )}
      </div>
    </div>

    {!isList && (
      <div className="p-5 space-y-4 bg-white/40">
        <div className="flex gap-4">
          <div className="flex-1 bg-white/60 p-3 rounded-xl border border-white/50 flex flex-col items-center justify-center text-center shadow-sm">
            <WeatherIcon condition={prediction.weather.condition} className="w-6 h-6 text-gray-700" />
            <span className="text-sm font-bold text-gray-800 mt-1">{prediction.weather.condition}</span>
            <span className="text-xs text-gray-500">{prediction.weather.temp}°C</span>
          </div>
          <div className="flex-1 bg-white/60 p-3 rounded-xl border border-white/50 flex flex-col items-center justify-center text-center shadow-sm">
            {vehicleType === 'Heavy Transport' ? (
              <Truck className={cn("w-6 h-6", prediction.trafficVolume === 'Low' ? "text-green-500" : prediction.trafficVolume === 'Medium' ? "text-amber-500" : "text-red-500")} />
            ) : (
              <Car className={cn("w-6 h-6", prediction.trafficVolume === 'Low' ? "text-green-500" : prediction.trafficVolume === 'Medium' ? "text-amber-500" : "text-red-500")} />
            )}
            <span className="text-sm font-bold text-gray-800 mt-1">{prediction.trafficVolume}</span>
            <span className="text-xs text-gray-500">Traffic</span>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Analysis Feedback</h4>
          <ul className="space-y-2">
            {prediction.reasoning.map((reason, idx) => (
              <motion.li
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.1 }}
                key={idx}
                className="text-xs text-gray-700 bg-white/60 p-2.5 rounded-lg border border-white shadow-sm flex items-start gap-2"
              >
                <div className="mt-1 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                {reason}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </div>
);

const Planner: React.FC<PlannerProps> = ({ selectedLocation }) => {
  const [dateStr, setDateStr] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [timeStr, setTimeStr] = useState('10:00');

  // View mode
  const [mode, setMode] = useState<'single' | 'search'>('search');

  // Filters
  const [weatherFilter, setWeatherFilter] = useState<SearchFilters['weather']>('Any');
  const [vehicleType, setVehicleType] = useState<SearchFilters['vehicleType']>('All');
  const [scoreOperator, setScoreOperator] = useState<SearchFilters['scoreOperator']>('better');
  const [targetScore, setTargetScore] = useState<number>(69);
  const [daysToSearch, setDaysToSearch] = useState<number>(3);

  // Loading state
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Derive predictions directly during render if we are not "analyzing"
  const predictions = useMemo(() => {
    if (!selectedLocation || isAnalyzing) {
      return { single: null, list: [] };
    }

    const [year, month, day] = dateStr.split('-').map(Number);
    const [hours, minutes] = timeStr.split(':').map(Number);
    const baseDate = new Date(year, month - 1, day, hours, minutes);

    const filters: SearchFilters = {
      weather: weatherFilter,
      vehicleType,
      scoreOperator,
      targetScore
    };

    if (mode === 'single') {
      return {
        single: getPrediction(selectedLocation.lat, selectedLocation.lng, baseDate, filters),
        list: []
      };
    } else {
      return {
        single: null,
        list: findBestTimeSlots(selectedLocation.lat, selectedLocation.lng, baseDate, daysToSearch, filters).slice(0, 10)
      };
    }
  }, [selectedLocation, dateStr, timeStr, mode, weatherFilter, vehicleType, scoreOperator, targetScore, daysToSearch, isAnalyzing]);

  useEffect(() => {
    if (selectedLocation) {
      // Simulate network request/analysis delay for polish
      const timer = setTimeout(() => {
        setIsAnalyzing(false);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [selectedLocation, dateStr, timeStr, mode, weatherFilter, vehicleType, scoreOperator, targetScore, daysToSearch]);

  // When inputs change, trigger the analyzing state
  const handleInputChange = <T,>(setter: (val: T) => void, value: T) => {
    setIsAnalyzing(true);
    setter(value);
  };

  return (
    <div className="absolute top-4 left-4 w-96 max-w-[calc(100vw-32px)] flex flex-col gap-4 z-10 max-h-[calc(100vh-32px)]">

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass p-5 text-gray-900 shrink-0 shadow-xl border border-white/30 backdrop-blur-xl bg-white/70"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
            A
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-gray-900">Autobahn Traffic</h1>
            <p className="text-xs text-gray-500 font-semibold uppercase tracking-wider">Construction Planner</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex bg-gray-200/50 p-1 rounded-lg">
            <button
              onClick={() => handleInputChange(setMode, 'search')}
              className={cn("flex-1 text-xs font-semibold py-1.5 rounded-md transition-all", mode === 'search' ? "bg-white shadow-sm text-blue-600" : "text-gray-500 hover:text-gray-700")}
            >
              Find Slots
            </button>
            <button
              onClick={() => handleInputChange(setMode, 'single')}
              className={cn("flex-1 text-xs font-semibold py-1.5 rounded-md transition-all", mode === 'single' ? "bg-white shadow-sm text-blue-600" : "text-gray-500 hover:text-gray-700")}
            >
              Single Date
            </button>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-500" />
              Target Location
            </label>
            <div className={cn(
              "px-3 py-2 rounded-lg border border-gray-200 bg-white/60 text-sm transition-all shadow-inner",
              !selectedLocation && "text-gray-400 italic border-dashed border-gray-300"
            )}>
              {selectedLocation
                ? `${selectedLocation.lat.toFixed(4)}° N, ${selectedLocation.lng.toFixed(4)}° E`
                : "Select a point on the map..."
              }
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-500" />
                Start Date
              </label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => handleInputChange(setDateStr, e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white/60 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm"
              />
            </div>
            {mode === 'single' ? (
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  Time
                </label>
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => handleInputChange(setTimeStr, e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white/60 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm"
                />
              </div>
            ) : (
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  Search Window
                </label>
                <select
                  value={daysToSearch}
                  onChange={(e) => handleInputChange(setDaysToSearch, Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white/60 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none transition-all shadow-sm"
                >
                  <option value={1}>24 Hours</option>
                  <option value={3}>3 Days</option>
                  <option value={7}>7 Days</option>
                </select>
              </div>
            )}
          </div>

          {/* Advanced Filters */}
          <div className="pt-3 border-t border-gray-200/50 space-y-3">
            <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Filters
            </h3>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-gray-500 mb-1 block">Weather</label>
                <select value={weatherFilter} onChange={(e) => handleInputChange(setWeatherFilter, e.target.value as SearchFilters['weather'])} className="w-full text-xs px-2 py-1 rounded-md bg-white/60 border border-gray-200">
                  <option value="Any">Any</option>
                  <option value="Clear">Clear</option>
                  <option value="Cloudy">Cloudy</option>
                  <option value="Rain">Rain</option>
                  <option value="Snow">Snow</option>
                </select>
              </div>
              <div className="flex-1">
                <label className="text-[10px] font-semibold text-gray-500 mb-1 block">Vehicle Type</label>
                <select value={vehicleType} onChange={(e) => handleInputChange(setVehicleType, e.target.value as SearchFilters['vehicleType'])} className="w-full text-xs px-2 py-1 rounded-md bg-white/60 border border-gray-200">
                  <option value="All">All Types</option>
                  <option value="Cars">Cars Only</option>
                  <option value="Heavy Transport">Heavy Transport</option>
                </select>
              </div>
            </div>

            {mode === 'search' && (
              <div className="bg-white/40 p-2.5 rounded-lg border border-white/50 shadow-sm flex items-center gap-2">
                <span className="text-xs font-medium text-gray-700">Score</span>
                <select
                  value={scoreOperator}
                  onChange={e => handleInputChange(setScoreOperator, e.target.value as SearchFilters['scoreOperator'])}
                  className="text-xs px-1.5 py-1 rounded bg-white border border-gray-200 outline-none text-blue-600 font-semibold"
                >
                  <option value="better">Better Than {'>'}</option>
                  <option value="worse">Worse Than {'<'}</option>
                </select>
                <input
                  type="number"
                  value={targetScore}
                  onChange={e => handleInputChange(setTargetScore, Number(e.target.value))}
                  className="w-14 text-xs px-1.5 py-1 rounded bg-white border border-gray-200 outline-none font-semibold text-center"
                />
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <div className="flex-1 overflow-y-auto rounded-2xl custom-scrollbar z-10 shadow-xl backdrop-blur-xl">
        <AnimatePresence mode="wait">
          {isAnalyzing ? (
            <motion.div
              key="analyzing"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass p-4 flex items-center justify-center gap-3 text-blue-600 font-medium bg-white/70"
            >
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Crunching data...</span>
            </motion.div>
          ) : mode === 'single' && predictions.single ? (
            <motion.div
              key="single"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass bg-white/60 border border-white/30"
            >
              <ResultCard prediction={predictions.single} vehicleType={vehicleType || 'All'} />
            </motion.div>
          ) : mode === 'search' && predictions.list.length > 0 ? (
            <motion.div
              key="search"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass bg-white/60 border border-white/30 divide-y divide-white/20"
            >
              <div className="p-3 bg-blue-500/10 border-b border-white/30 flex items-center gap-2 text-xs font-bold text-blue-800 uppercase tracking-wider">
                <Search className="w-3.5 h-3.5" />
                Found {predictions.list.length} {predictions.list.length === 10 && "+"} Slots
              </div>
              {predictions.list.map((res, i) => (
                <ResultCard key={i} prediction={res} isList vehicleType={vehicleType || 'All'} />
              ))}
            </motion.div>
          ) : (mode === 'search' && selectedLocation && !isAnalyzing && predictions.list.length === 0) ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="glass bg-white/60 p-5 text-center border border-white/30"
            >
              <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2 opacity-80" />
              <p className="text-sm font-semibold text-gray-800">No time slots found</p>
              <p className="text-xs text-gray-500 mt-1">Try adjusting your filters or score threshold.</p>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default Planner;
