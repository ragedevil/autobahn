import React, { useRef, useState, useEffect, useMemo } from 'react';
import Map, { Source, Layer, NavigationControl, Marker } from 'react-map-gl/maplibre';
import type { MapRef, MapMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { FeatureCollection } from 'geojson';

interface MapViewProps {
  onLocationSelect?: (lat: number, lng: number) => void;
  selectedLocation?: { lat: number; lng: number } | null;
}

const MapView: React.FC<MapViewProps> = ({ onLocationSelect, selectedLocation }) => {
  const mapRef = useRef<MapRef>(null);
  const [viewState, setViewState] = useState({
    longitude: 11.58,
    latitude: 48.14,
    zoom: 7,
    pitch: 45
  });

  const [hoveredRoute, setHoveredRoute] = useState<string | null>(null);
  const [geoData, setGeoData] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    fetch('/highways.geojson')
      .then(res => res.json())
      .then((data: FeatureCollection) => {
        data.features.forEach((f) => {
          if (f.properties) {
            // Assign some mock values for traffic based on the name or index
            const isSlow = f.properties.name === 'A8';
            f.properties.trafficSeverity = isSlow ? 0.8 : 0.3;
            f.properties.speed = isSlow ? 30 : 90;
          }
        });
        setGeoData(data);
      })
      .catch(err => console.error("Failed to load highways:", err));
  }, []);

  // Simple animation loop for traffic flow
  const [dashOffset, setDashOffset] = useState(0);
  useEffect(() => {
    let animationFrame: number;
    const animate = () => {
      setDashOffset((prev) => (prev - 0.1) % 100);
      animationFrame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  const onClick = (event: MapMouseEvent) => {
    const feature = event.features?.[0];
    if (feature && feature.properties?.name) {
      if (onLocationSelect) {
        onLocationSelect(event.lngLat.lat, event.lngLat.lng);
      }
    }
  };

  const onMouseMove = (event: MapMouseEvent) => {
    if (event.features && event.features.length > 0) {
      const feature = event.features[0];
      if (feature.properties?.name) {
        setHoveredRoute(feature.properties.name);
      }
    }
  };

  const onMouseLeave = () => {
    setHoveredRoute(null);
  };

  const a8Features = useMemo(() => {
    if (!geoData) return { type: 'FeatureCollection', features: [] } as FeatureCollection;
    return {
      type: 'FeatureCollection',
      features: geoData.features.filter(f => f.properties?.name === 'A8')
    } as FeatureCollection;
  }, [geoData]);

  const otherFeatures = useMemo(() => {
    if (!geoData) return { type: 'FeatureCollection', features: [] } as FeatureCollection;
    return {
      type: 'FeatureCollection',
      features: geoData.features.filter(f => f.properties?.name !== 'A8')
    } as FeatureCollection;
  }, [geoData]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <Map
        ref={mapRef}
        {...viewState}
        onMove={(evt) => setViewState(evt.viewState)}
        onClick={onClick}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        interactiveLayerIds={['highway-click-layer']}
        cursor={hoveredRoute ? 'pointer' : 'default'}
        mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json"
      >
        <NavigationControl position="top-right" />

        {geoData && (
          <Source id="highways" type="geojson" data={geoData}>
            {/* Base invisible interactive layer (fat line for easier clicking) */}
            <Layer
              id="highway-click-layer"
              type="line"
              paint={{
                'line-width': 20,
                'line-color': 'transparent'
              }}
            />

            {/* Base route layer (outline) */}
            <Layer
              id="highway-base"
              type="line"
              paint={{
                'line-color': [
                  'case',
                  ['==', ['get', 'name'], hoveredRoute], '#ffffff',
                  '#333333'
                ],
                'line-width': [
                  'case',
                  ['==', ['get', 'name'], hoveredRoute], 8,
                  6
                ]
              }}
            />

            {/* Traffic severity layer */}
            <Layer
              id="highway-traffic"
              type="line"
              paint={{
                'line-color': [
                  'step',
                  ['get', 'trafficSeverity'],
                  '#22c55e', // Green - fast
                  0.4, '#eab308', // Yellow - medium
                  0.7, '#f97316', // Orange - heavy
                  1, '#ef4444'  // Red - slow
                ],
                'line-width': 4
              }}
            />
          </Source>
        )}

        {geoData && (
          <>
            {/* Separate source for A8 to give it a specific animation speed */}
            <Source id="highway-a8" type="geojson" data={a8Features}>
              <Layer
                id="highway-traffic-anim-a8"
                type="line"
                paint={{
                  'line-color': 'rgba(255, 255, 255, 0.7)',
                  'line-width': 2,
                  'line-dasharray': [Math.abs((dashOffset * 0.3) % 4), 2, 4 - Math.abs((dashOffset * 0.3) % 4), 2]
                }}
              />
            </Source>

            {/* Separate source for others to give it a specific animation speed */}
            <Source id="highway-other" type="geojson" data={otherFeatures}>
              <Layer
                id="highway-traffic-anim-other"
                type="line"
                paint={{
                  'line-color': 'rgba(255, 255, 255, 0.7)',
                  'line-width': 2,
                  'line-dasharray': [Math.abs((dashOffset * 1.2) % 4), 2, 4 - Math.abs((dashOffset * 1.2) % 4), 2]
                }}
              />
            </Source>

            <Source id="highway-labels-source" type="geojson" data={geoData}>
              {/* Autobahn Number Labels */}
              <Layer
                id="highway-labels"
                type="symbol"
                layout={{
                  'symbol-placement': 'line',
                  'symbol-spacing': 200,
                  'text-field': ['get', 'name'],
                  'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
                  'text-size': 14,
                  'text-justify': 'center',
                  'text-keep-upright': true
                }}
                paint={{
                  'text-color': '#ffffff',
                  'text-halo-color': '#000000',
                  'text-halo-width': 2
                }}
              />
            </Source>
          </>
        )}

        {/* Selected location marker */}
        {selectedLocation && (
          <Marker
            longitude={selectedLocation.lng}
            latitude={selectedLocation.lat}
            anchor="bottom"
          >
            <div className="w-4 h-4 bg-blue-500 rounded-full border-2 border-white shadow-[0_0_10px_rgba(59,130,246,0.8)] animate-pulse" />
          </Marker>
        )}
      </Map>
    </div>
  );
};

export default MapView;
