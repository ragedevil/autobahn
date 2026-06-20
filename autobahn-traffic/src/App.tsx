import { useState } from 'react';
import MapView from './components/Map';
import Planner from './components/Planner';

function App() {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);

  const handleLocationSelect = (lat: number, lng: number) => {
    setSelectedLocation({ lat, lng });
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-100">
      <MapView 
        onLocationSelect={handleLocationSelect} 
        selectedLocation={selectedLocation} 
      />
      <Planner selectedLocation={selectedLocation} />
    </div>
  );
}

export default App;
