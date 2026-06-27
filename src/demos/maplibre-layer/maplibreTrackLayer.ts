import maplibregl from "maplibre-gl";
import type { FeatureCollection } from "geojson";

import aircraftIcon from "../../assets/air.svg?url";
import vesselIcon from "../../assets/vessel.svg?url";

export const TRACK_SOURCE_ID = "tracks-source";
export const TRACK_LAYER_ID = "tracks-layer";

const loadImage = (url: string): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
};

export const addTrackImages = async (map: maplibregl.Map) => {
  const aircraft = await loadImage(aircraftIcon);
  const vessel = await loadImage(vesselIcon);

  if (!map.hasImage("aircraft")) {
    map.addImage("aircraft", aircraft);
  }

  if (!map.hasImage("vessel")) {
    map.addImage("vessel", vessel);
  }
};

export const addTrackLayer = async (map: maplibregl.Map) => {
  await addTrackImages(map);

  if (!map.getSource(TRACK_SOURCE_ID)) {
    map.addSource(TRACK_SOURCE_ID, {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: [],
      },
    });
  }

  if (!map.getLayer(TRACK_LAYER_ID)) {
    map.addLayer({
      id: TRACK_LAYER_ID,
      type: "symbol",
      source: TRACK_SOURCE_ID,
      layout: {
        "icon-image": [
          "match",
          ["get", "type"],
          "aircraft",
          "aircraft",
          "vessel",
          "vessel",
          "aircraft",
        ],
        "icon-size": 0.03,
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "icon-rotation-alignment": "map",
        "icon-rotate": ["get", "heading"],
      },
    });
  }
};

export const updateTrackSource = (
  map: maplibregl.Map,
  geojson: FeatureCollection
) => {
  const source = map.getSource(TRACK_SOURCE_ID) as maplibregl.GeoJSONSource;

  if (!source) return;

  source.setData(geojson);
};
