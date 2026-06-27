import type { Track } from "../../models/track.model";

export const tracksToGeoJson = (tracks: Track[]) => ({
  type: "FeatureCollection" as const,
  features: tracks.map((track) => ({
    type: "Feature" as const,
    geometry: {
      type: "Point" as const,
      coordinates: [track.lng, track.lat],
    },
    properties: {
      id: track.id,
      name: track.name,
      type: track.type,
      heading: track.heading,
      speed: track.speed,
      altitude: track.altitude,
    },
  })),
});
