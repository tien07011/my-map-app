import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Track } from "../models/track.model";
import {
  buildTrackGrid,
  getTrackName,
  TRACK_HEADING_SCALE,
} from "../utils/packedTracks";
import type { RootState } from "./store";

export const TRACK_TYPE_AIRCRAFT = 1;
export const TRACK_TYPE_VESSEL = 2;

export type PackedTrackType =
  | typeof TRACK_TYPE_AIRCRAFT
  | typeof TRACK_TYPE_VESSEL;

export interface PackedTracksState {
  ids: Uint32Array;
  types: Uint8Array;
  lat: Float32Array;
  lng: Float32Array;
  heading: Uint16Array;
  speed: Uint16Array;
  altitude: Uint16Array;
  updatedAt: Uint32Array;
  grid: {
    offsets: Uint32Array;
    indices: Uint32Array;
  };
  version: number;
}

const initialState: PackedTracksState = {
  ids: new Uint32Array(0),
  types: new Uint8Array(0),
  lat: new Float32Array(0),
  lng: new Float32Array(0),
  heading: new Uint16Array(0),
  speed: new Uint16Array(0),
  altitude: new Uint16Array(0),
  updatedAt: new Uint32Array(0),
  grid: { offsets: new Uint32Array(0), indices: new Uint32Array(0) },
  version: 0,
};

const random = (min: number, max: number) => Math.random() * (max - min) + min;
const toPackedType = (type: Track["type"]): PackedTrackType =>
  type === "aircraft" ? TRACK_TYPE_AIRCRAFT : TRACK_TYPE_VESSEL;
const toTrackType = (type: number): Track["type"] =>
  type === TRACK_TYPE_AIRCRAFT ? "aircraft" : "vessel";

const findTrackIndex = (state: PackedTracksState, id: number) => {
  const likelyIndex = id - 1;
  if (state.ids[likelyIndex] === id) return likelyIndex;
  return state.ids.findIndex((candidate) => candidate === id);
};

const unpackTrack = (state: PackedTracksState, index: number): Track => ({
  id: state.ids[index],
  name: getTrackName(state, index),
  type: toTrackType(state.types[index]),
  lat: state.lat[index],
  lng: state.lng[index],
  heading: state.heading[index] / TRACK_HEADING_SCALE,
  speed: state.speed[index],
  altitude: state.altitude[index],
  updatedAt: state.updatedAt[index] * 1000,
});

const resize = <T extends Uint8Array | Uint16Array | Uint32Array | Float32Array>(
  TypedArray: { new (size: number): T },
  values: T,
  size: number
) => {
  const next = new TypedArray(size);
  next.set(values.subarray(0, Math.min(values.length, size)));
  return next;
};

const resizeState = (state: PackedTracksState, size: number) => {
  state.ids = resize(Uint32Array, state.ids, size);
  state.types = resize(Uint8Array, state.types, size);
  state.lat = resize(Float32Array, state.lat, size);
  state.lng = resize(Float32Array, state.lng, size);
  state.heading = resize(Uint16Array, state.heading, size);
  state.speed = resize(Uint16Array, state.speed, size);
  state.altitude = resize(Uint16Array, state.altitude, size);
  state.updatedAt = resize(Uint32Array, state.updatedAt, size);
};

const writeTrackAt = (state: PackedTracksState, index: number, track: Track) => {
  state.ids[index] = track.id;
  state.types[index] = toPackedType(track.type);
  state.lat[index] = track.lat;
  state.lng[index] = track.lng;
  state.heading[index] = Math.round(track.heading * TRACK_HEADING_SCALE);
  state.speed[index] = Math.round(track.speed);
  state.altitude[index] = Math.round(track.altitude);
  state.updatedAt[index] = Math.floor(track.updatedAt / 1000);
};

const rebuildGrid = (state: PackedTracksState) => {
  state.grid = buildTrackGrid(state.lng, state.lat);
};

const tracksSlice = createSlice({
  name: "tracks",
  initialState,
  reducers: {
    setPackedTracks(_state, action: PayloadAction<PackedTracksState>) {
      return action.payload;
    },
    addTrack(state, action: PayloadAction<Track>) {
      if (findTrackIndex(state, action.payload.id) >= 0) return;
      const index = state.ids.length;
      resizeState(state, index + 1);
      writeTrackAt(state, index, action.payload);
      rebuildGrid(state);
      state.version += 1;
    },
    updateTrack(state, action: PayloadAction<Track>) {
      const index = findTrackIndex(state, action.payload.id);
      if (index < 0) return;
      writeTrackAt(state, index, action.payload);
      rebuildGrid(state);
      state.version += 1;
    },
    upsertTrack(state, action: PayloadAction<Track>) {
      const index = findTrackIndex(state, action.payload.id);
      if (index < 0) {
        const nextIndex = state.ids.length;
        resizeState(state, nextIndex + 1);
        writeTrackAt(state, nextIndex, action.payload);
      } else {
        writeTrackAt(state, index, action.payload);
      }
      rebuildGrid(state);
      state.version += 1;
    },
    removeTrack(state, action: PayloadAction<number>) {
      const index = findTrackIndex(state, action.payload);
      if (index < 0) return;
      const last = state.ids.length - 1;
      if (index !== last) {
        state.ids[index] = state.ids[last];
        state.types[index] = state.types[last];
        state.lat[index] = state.lat[last];
        state.lng[index] = state.lng[last];
        state.heading[index] = state.heading[last];
        state.speed[index] = state.speed[last];
        state.altitude[index] = state.altitude[last];
        state.updatedAt[index] = state.updatedAt[last];
      }
      resizeState(state, last);
      rebuildGrid(state);
      state.version += 1;
    },
    clearTracks() {
      return initialState;
    },
    advanceFakeTracks(state) {
      const now = Math.floor(Date.now() / 1000);
      for (let index = 0; index < state.ids.length; index += 1) {
        const isAircraft = state.types[index] === TRACK_TYPE_AIRCRAFT;
        const distance = state.speed[index] / 3600 / (isAircraft ? 30 : 6);
        const heading = state.heading[index] / TRACK_HEADING_SCALE;
        const rad = (heading * Math.PI) / 180;
        state.lat[index] = Math.max(-89.9, Math.min(89.9, state.lat[index] + Math.cos(rad) * distance));
        const nextLng = state.lng[index] + Math.sin(rad) * distance;
        state.lng[index] = ((nextLng + 180) % 360 + 360) % 360 - 180;
        state.heading[index] = Math.round(
          ((heading + random(isAircraft ? -10 : -3, isAircraft ? 10 : 3) + 360) % 360) *
            TRACK_HEADING_SCALE
        );
        state.speed[index] = Math.round(isAircraft
          ? Math.max(300, Math.min(950, state.speed[index] + random(-30, 30)))
          : Math.max(4, Math.min(45, state.speed[index] + random(-2, 2))));
        state.altitude[index] = Math.round(isAircraft
          ? Math.max(1000, Math.min(13000, state.altitude[index] + random(-200, 200)))
          : 0);
        state.updatedAt[index] = now;
      }
      rebuildGrid(state);
      state.version += 1;
    },
  },
});

export const {
  addTrack,
  advanceFakeTracks,
  clearTracks,
  removeTrack,
  setPackedTracks,
  updateTrack,
  upsertTrack,
} = tracksSlice.actions;

export const selectPackedTracks = (state: RootState) => state.tracks;
export const selectTrackIds = (state: RootState) => state.tracks.ids;
export const selectTrackTotal = (state: RootState) => state.tracks.ids.length;
export const selectTrackVersion = (state: RootState) => state.tracks.version;
export const selectTracks = (state: RootState) =>
  Array.from(state.tracks.ids, (_, index) => unpackTrack(state.tracks, index));
export const selectTrackById = (state: RootState, id: number) => {
  const index = findTrackIndex(state.tracks, id);
  return index < 0 ? undefined : unpackTrack(state.tracks, index);
};
export const selectTrackEntities = (state: RootState) => {
  const entities: Record<number, Track> = {};
  state.tracks.ids.forEach((id, index) => {
    entities[id] = unpackTrack(state.tracks, index);
  });
  return entities;
};

export const tracksReducer = tracksSlice.reducer;
