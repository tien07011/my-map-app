import type { EntityId } from "@reduxjs/toolkit";

import type { Track } from "../../models/track.model";

export const tracksToGeoJson = (
  ids: EntityId[],
  entities: Record<EntityId, Track | undefined>
) => {
  const features = [];

  for (const id of ids) {
    const track = entities[id];

    if (!track) continue;

    features.push({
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
    });
  }

  return {
    type: "FeatureCollection" as const,
    features,
  };
};
