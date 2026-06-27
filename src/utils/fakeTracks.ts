import type { Track } from "../models/track.model";

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const randomTrackType = (): Track["type"] =>
  Math.random() > 0.5 ? "aircraft" : "vessel";

const createFakeTrack = (index: number): Track => {
  const type = randomTrackType();
  const isAircraft = type === "aircraft";

  return {
    id: index + 1,
    name: `${isAircraft ? "VN" : "SHIP"}-${1000 + index}`,
    type,
    lat: random(8, 23),
    lng: random(102, 110),
    heading: random(0, 360),
    speed: isAircraft ? random(500, 900) : random(8, 35),
    altitude: isAircraft ? random(8000, 12000) : 0,
    updatedAt: Date.now(),
  };
};

export const createFakeTracks = (count = 100): Track[] => {
  return Array.from({ length: count }, (_, index) => createFakeTrack(index));
};

export const updateFakeTracks = (tracks: Track[]): Track[] => {
  return tracks.map((track) => {
    const isAircraft = track.type === "aircraft";
    const distance = track.speed / 3600 / (isAircraft ? 30 : 6);
    const rad = (track.heading * Math.PI) / 180;

    return {
      ...track,
      lat: track.lat + Math.cos(rad) * distance,
      lng: track.lng + Math.sin(rad) * distance,
      heading: (track.heading + random(isAircraft ? -10 : -3, isAircraft ? 10 : 3) + 360) % 360,
      speed: isAircraft
        ? Math.max(300, Math.min(950, track.speed + random(-30, 30)))
        : Math.max(4, Math.min(45, track.speed + random(-2, 2))),
      altitude: isAircraft
        ? Math.max(1000, Math.min(13000, track.altitude + random(-200, 200)))
        : 0,
      updatedAt: Date.now(),
    };
  });
};
