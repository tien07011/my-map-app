import type maplibregl from "maplibre-gl";

import type { MapViewport } from "../../store/mapViewportSlice";

export const getMapViewport = (map: maplibregl.Map): MapViewport => {
  const center = map.getCenter();

  return {
    bearing: map.getBearing(),
    center: [center.lng, center.lat],
    pitch: map.getPitch(),
    zoom: map.getZoom(),
  };
};
