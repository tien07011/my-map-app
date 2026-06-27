import maplibregl from "maplibre-gl";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export const createBaseMap = (container: HTMLElement) => {
  return new maplibregl.Map({
    container,
    center: [105.8542, 21.0285],
    zoom: 5,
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
