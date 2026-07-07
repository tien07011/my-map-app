import {
  TRACK_TYPE_AIRCRAFT,
  type PackedTracksState,
} from "../../store/tracksSlice";

export interface TrackGeoJsonBounds {
  east: number;
  north: number;
  south: number;
  west: number;
}

interface TracksToGeoJsonOptions {
  bounds?: TrackGeoJsonBounds;
  maxFeatures?: number;
}

export const tracksToGeoJson = (
  tracks: PackedTracksState,
  options: TracksToGeoJsonOptions = {}
) => {
  const features = [];
  const { bounds, maxFeatures = Number.POSITIVE_INFINITY } = options;

  for (let index = 0; index < tracks.ids.length; index += 1) {
    const lng = tracks.lng[index];
    const lat = tracks.lat[index];

    if (
      bounds &&
      (lng < bounds.west ||
        lng > bounds.east ||
        lat < bounds.south ||
        lat > bounds.north)
    ) {
      continue;
    }

    features.push({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [lng, lat],
      },
      properties: {
        id: tracks.ids[index],
        name: tracks.names[index],
        type:
          tracks.types[index] === TRACK_TYPE_AIRCRAFT ? "aircraft" : "vessel",
        heading: tracks.heading[index],
        speed: tracks.speed[index],
        altitude: tracks.altitude[index],
      },
    });

    if (features.length >= maxFeatures) break;
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
};
