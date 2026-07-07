import {
  TRACK_TYPE_AIRCRAFT,
  type PackedTracksState,
} from "../../store/tracksSlice";

export const tracksToGeoJson = (tracks: PackedTracksState) => {
  const features = [];

  for (let index = 0; index < tracks.ids.length; index += 1) {
    features.push({
      type: "Feature" as const,
      geometry: {
        type: "Point" as const,
        coordinates: [tracks.lng[index], tracks.lat[index]],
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
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
};
