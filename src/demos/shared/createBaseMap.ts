import maplibregl from "maplibre-gl";

import type { MapViewport } from "../../store/mapViewportSlice";

const MAP_STYLE_URL = "https://demotiles.maplibre.org/style.json";

export const createBaseMap = (
  container: HTMLElement,
  viewport: MapViewport
) => {
  return new maplibregl.Map({
    container,
    bearing: viewport.bearing,
    center: viewport.center,
    pitch: viewport.pitch,
    zoom: viewport.zoom,
    style: MAP_STYLE_URL,
  });
};
