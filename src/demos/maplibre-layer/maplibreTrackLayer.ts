import maplibregl from "maplibre-gl";
import type { FeatureCollection } from "geojson";

import {
  getTrackIconImageData,
  loadTrackIconBitmaps,
  TRACK_ICON_IMAGE_IDS,
} from "../shared/trackIcons";

export const TRACK_SOURCE_ID = "tracks-source";
export const TRACK_LAYER_ID = "tracks-layer";

export const addTrackImages = async (map: maplibregl.Map) => {
  const icons = await loadTrackIconBitmaps();

  if (!map.hasImage(TRACK_ICON_IMAGE_IDS.aircraft)) {
    map.addImage(
      TRACK_ICON_IMAGE_IDS.aircraft,
      getTrackIconImageData(icons.aircraft)
    );
  }

  if (!map.hasImage(TRACK_ICON_IMAGE_IDS.vessel)) {
    map.addImage(
      TRACK_ICON_IMAGE_IDS.vessel,
      getTrackIconImageData(icons.vessel)
    );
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
          TRACK_ICON_IMAGE_IDS.aircraft,
          "vessel",
          TRACK_ICON_IMAGE_IDS.vessel,
          TRACK_ICON_IMAGE_IDS.aircraft,
        ],
        "icon-size": 1,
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
