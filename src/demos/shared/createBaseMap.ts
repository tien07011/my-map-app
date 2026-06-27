import maplibregl from "maplibre-gl";

import type { MapViewport } from "../../store/mapViewportSlice";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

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
    style: {
      version: 8,
      sources: {
        osm: {
          type: "raster",
          tiles: [TILE_URL],
          tileSize: 256,
          minzoom: 0,
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: "osm",
          type: "raster",
          source: "osm",
        },
      ],
    },
  });
};
