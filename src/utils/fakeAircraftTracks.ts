import type { Track } from "../models/track.model";

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

export const createFakeAircraftTracks = (count = 100): Track[] => {
  return Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    name: `VN-${1000 + index}`,
    type: "aircraft",
    lat: random(8, 23),
    lng: random(102, 110),
    heading: random(0, 360),
    speed: random(500, 900),
    altitude: random(8000, 12000),
    updatedAt: Date.now(),
  }));
};

export const updateFakeAircraftTracks = (tracks: Track[]): Track[] => {
  return tracks.map((track) => {
    const distance = track.speed / 3600 / 30; // đơn giản hóa
    const rad = (track.heading * Math.PI) / 180;

    return {
      ...track,
      lat: track.lat + Math.cos(rad) * distance,
      lng: track.lng + Math.sin(rad) * distance,
      heading: (track.heading + random(-10, 10) + 360) % 360,
      speed: Math.max(300, Math.min(950, track.speed + random(-30, 30))),
      altitude: Math.max(
        1000,
        Math.min(13000, track.altitude + random(-200, 200))
      ),
      updatedAt: Date.now(),
    };
  });
};
