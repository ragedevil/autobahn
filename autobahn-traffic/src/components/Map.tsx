import React, { useRef, useState } from 'react';
import Map, { Source, Layer, NavigationControl } from 'react-map-gl/maplibre';
import type { MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapViewProps {
  onLocationSelect?: (lat: number, lng: number) => void;
  selectedLocation?: { lat: number; lng: number } | null;
}

// Approximate GeoJSON for A8 and A93 in Southern Bavaria
const highwaysGeoJSON: any = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'A8' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [10.898, 48.401], // near Augsburg
          [11.558, 48.137], // near Munich
          [12.123, 47.822], // near Rosenheim
          [12.653, 47.810], // near Traunstein
          [12.981, 47.795]  // near Salzburg border
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'A93' },
      geometry: {
        type: 'LineString',
        coordinates: [
          [12.189, 47.662], // Inntal Dreieck (joins A8)
          [12.158, 47.734],
          [12.131, 47.811],
          [12.138, 48.012], // Wasserburg area
          [12.095, 48.552], // Landshut area
          [12.100, 49.013], // Regensburg
        ]
      }
    }
  ]
};

const MapView: React.FC<MapViewProps> = ({ onLocationSelect, selectedLocation }) => {
  const mapRef = useRef<MapRef>(null);

  const [viewState, setViewState] = useState({
    longitude: 11.8, // Center between Munich and Rosenheim
    latitude: 48.0,
    zoom: 7.5,
    pitch: 45,
    bearing: 0
  });

  const onClick = (event: any) => {
    if (onLocationSelect && event.lngLat) {
      onLocationSelect(event.lngLat.lat, event.lngLat.lng);
    }
  };

  return (
    <div className="absolute inset-0 w-full h-full">
      <Map
        ref={mapRef}
        {...viewState}
        onMove={(evt: any) => setViewState(evt.viewState)}
        onClick={onClick}
        mapStyle="https://basemaps.cartocdn.com/gl/positron-gl-style/style.json"
        interactiveLayerIds={['highway-layer']}
      >
        <NavigationControl position="top-right" />

        <Source id="highways" type="geojson" data={highwaysGeoJSON}>
          <Layer
            id="highway-layer"
            type="line"
            paint={{
              'line-color': ['match', ['get', 'name'], 'A8', '#00549F', 'A93', '#FFB81C', '#ccc'],
              'line-width': 6,
              'line-opacity': 0.8
            }}
          />
        </Source>

        {selectedLocation && (
          <Source
            id="selected-pin"
            type="geojson"
            data={{
              type: 'FeatureCollection',
              features: [
                {
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'Point',
                    coordinates: [selectedLocation.lng, selectedLocation.lat]
                  }
                }
              ]
            }}
          >
            <Layer
              id="selected-pin-layer"
              type="circle"
              paint={{
                'circle-radius': 8,
                'circle-color': '#ef4444', // Red 500
                'circle-stroke-width': 3,
                'circle-stroke-color': '#ffffff'
              }}
            />
          </Source>
        )}
      </Map>
    </div>
  );
};

export default MapView;
