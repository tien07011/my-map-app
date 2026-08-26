/// <reference lib="webworker" />

import { createPackedFakeTracks } from "./packedTracks";

self.onmessage = (event: MessageEvent<number>) => {
  const tracks = createPackedFakeTracks(event.data);
  const buffers = [
    tracks.ids.buffer,
    tracks.types.buffer,
    tracks.lat.buffer,
    tracks.lng.buffer,
    tracks.heading.buffer,
    tracks.speed.buffer,
    tracks.altitude.buffer,
    tracks.updatedAt.buffer,
    tracks.grid.offsets.buffer,
    tracks.grid.indices.buffer,
  ];

  self.postMessage(tracks, { transfer: buffers });
};

export {};
