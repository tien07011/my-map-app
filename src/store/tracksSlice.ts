import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Track } from "../models/track.model";
import type { RootState } from "./store";

export const TRACK_TYPE_AIRCRAFT = 1;
export const TRACK_TYPE_VESSEL = 2;

export type PackedTrackType =
  | typeof TRACK_TYPE_AIRCRAFT
  | typeof TRACK_TYPE_VESSEL;

export interface PackedTracksState {
  ids: number[];
  idToIndex: Record<number, number>;
  names: string[];
  types: Uint8Array;
  lat: Float32Array;
  lng: Float32Array;
  heading: Float32Array;
  speed: Float32Array;
  altitude: Float32Array;
  updatedAt: Float64Array;
  version: number;
}

const EMPTY_UINT8 = new Uint8Array(0);
const EMPTY_FLOAT32 = new Float32Array(0);
const EMPTY_FLOAT64 = new Float64Array(0);

const initialState: PackedTracksState = {
  ids: [],
  idToIndex: {},
  names: [],
  types: EMPTY_UINT8,
  lat: EMPTY_FLOAT32,
  lng: EMPTY_FLOAT32,
  heading: EMPTY_FLOAT32,
  speed: EMPTY_FLOAT32,
  altitude: EMPTY_FLOAT32,
  updatedAt: EMPTY_FLOAT64,
  version: 0,
};

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const toPackedType = (type: Track["type"]): PackedTrackType =>
  type === "aircraft" ? TRACK_TYPE_AIRCRAFT : TRACK_TYPE_VESSEL;

const toTrackType = (type: PackedTrackType): Track["type"] =>
  type === TRACK_TYPE_AIRCRAFT ? "aircraft" : "vessel";

const createIdIndex = (ids: number[]) => {
  const idToIndex: Record<number, number> = {};

  ids.forEach((id, index) => {
    idToIndex[id] = index;
  });

  return idToIndex;
};

const packTracks = (tracks: Track[]): PackedTracksState => {
  const size = tracks.length;
  const ids = new Array<number>(size);
  const names = new Array<string>(size);
  const types = new Uint8Array(size);
  const lat = new Float32Array(size);
  const lng = new Float32Array(size);
  const heading = new Float32Array(size);
  const speed = new Float32Array(size);
  const altitude = new Float32Array(size);
  const updatedAt = new Float64Array(size);

  tracks.forEach((track, index) => {
    ids[index] = track.id;
    names[index] = track.name;
    types[index] = toPackedType(track.type);
    lat[index] = track.lat;
    lng[index] = track.lng;
    heading[index] = track.heading;
    speed[index] = track.speed;
    altitude[index] = track.altitude;
    updatedAt[index] = track.updatedAt;
  });

  return {
    ids,
    idToIndex: createIdIndex(ids),
    names,
    types,
    lat,
    lng,
    heading,
    speed,
    altitude,
    updatedAt,
    version: 0,
  };
};

const unpackTrack = (state: PackedTracksState, index: number): Track => ({
  id: state.ids[index],
  name: state.names[index],
  type: toTrackType(state.types[index] as PackedTrackType),
  lat: state.lat[index],
  lng: state.lng[index],
  heading: state.heading[index],
  speed: state.speed[index],
  altitude: state.altitude[index],
  updatedAt: state.updatedAt[index],
});

const resizeTypedArray = <T extends Uint8Array | Float32Array | Float64Array>(
  TypedArray: { new (size: number): T },
  values: T,
  nextSize: number
) => {
  const next = new TypedArray(nextSize);
  next.set(values.subarray(0, Math.min(values.length, nextSize)));
  return next;
};

const appendTrack = (state: PackedTracksState, track: Track) => {
  const index = state.ids.length;
  const nextSize = index + 1;

  state.ids.push(track.id);
  state.names.push(track.name);
  state.idToIndex[track.id] = index;
  state.types = resizeTypedArray(Uint8Array, state.types, nextSize);
  state.lat = resizeTypedArray(Float32Array, state.lat, nextSize);
  state.lng = resizeTypedArray(Float32Array, state.lng, nextSize);
  state.heading = resizeTypedArray(Float32Array, state.heading, nextSize);
  state.speed = resizeTypedArray(Float32Array, state.speed, nextSize);
  state.altitude = resizeTypedArray(Float32Array, state.altitude, nextSize);
  state.updatedAt = resizeTypedArray(Float64Array, state.updatedAt, nextSize);

  writeTrackAt(state, index, track);
};

const writeTrackAt = (state: PackedTracksState, index: number, track: Track) => {
  state.ids[index] = track.id;
  state.names[index] = track.name;
  state.types[index] = toPackedType(track.type);
  state.lat[index] = track.lat;
  state.lng[index] = track.lng;
  state.heading[index] = track.heading;
  state.speed[index] = track.speed;
  state.altitude[index] = track.altitude;
  state.updatedAt[index] = track.updatedAt;
};

const removeTrackAt = (state: PackedTracksState, index: number) => {
  const size = state.ids.length;
  const nextSize = size - 1;

  state.ids.splice(index, 1);
  state.names.splice(index, 1);

  const types = new Uint8Array(nextSize);
  const lat = new Float32Array(nextSize);
  const lng = new Float32Array(nextSize);
  const heading = new Float32Array(nextSize);
  const speed = new Float32Array(nextSize);
  const altitude = new Float32Array(nextSize);
  const updatedAt = new Float64Array(nextSize);

  if (index > 0) {
    types.set(state.types.subarray(0, index));
    lat.set(state.lat.subarray(0, index));
    lng.set(state.lng.subarray(0, index));
    heading.set(state.heading.subarray(0, index));
    speed.set(state.speed.subarray(0, index));
    altitude.set(state.altitude.subarray(0, index));
    updatedAt.set(state.updatedAt.subarray(0, index));
  }

  if (index < nextSize) {
    types.set(state.types.subarray(index + 1), index);
    lat.set(state.lat.subarray(index + 1), index);
    lng.set(state.lng.subarray(index + 1), index);
    heading.set(state.heading.subarray(index + 1), index);
    speed.set(state.speed.subarray(index + 1), index);
    altitude.set(state.altitude.subarray(index + 1), index);
    updatedAt.set(state.updatedAt.subarray(index + 1), index);
  }

  state.types = types;
  state.lat = lat;
  state.lng = lng;
  state.heading = heading;
  state.speed = speed;
  state.altitude = altitude;
  state.updatedAt = updatedAt;
  state.idToIndex = createIdIndex(state.ids);
};

const tracksSlice = createSlice({
  name: "tracks",
  initialState,
  reducers: {
    setTracks(_state, action: PayloadAction<Track[]>) {
      return packTracks(action.payload);
    },
    addTrack(state, action: PayloadAction<Track>) {
      if (state.idToIndex[action.payload.id] !== undefined) return;

      appendTrack(state, action.payload);
      state.version += 1;
    },
    updateTrack(state, action: PayloadAction<Track>) {
      const index = state.idToIndex[action.payload.id];

      if (index === undefined) return;

      writeTrackAt(state, index, action.payload);
      state.version += 1;
    },
    upsertTrack(state, action: PayloadAction<Track>) {
      const index = state.idToIndex[action.payload.id];

      if (index === undefined) {
        appendTrack(state, action.payload);
      } else {
        writeTrackAt(state, index, action.payload);
      }

      state.version += 1;
    },
    removeTrack(state, action: PayloadAction<number>) {
      const index = state.idToIndex[action.payload];

      if (index === undefined) return;

      removeTrackAt(state, index);
      state.version += 1;
    },
    clearTracks() {
      return { ...initialState, version: 0 };
    },
    advanceFakeTracks(state) {
      const now = Date.now();

      for (let index = 0; index < state.ids.length; index += 1) {
        const isAircraft = state.types[index] === TRACK_TYPE_AIRCRAFT;
        const distance = state.speed[index] / 3600 / (isAircraft ? 30 : 6);
        const rad = (state.heading[index] * Math.PI) / 180;

        state.lat[index] += Math.cos(rad) * distance;
        state.lng[index] += Math.sin(rad) * distance;
        state.heading[index] =
          (state.heading[index] +
            random(isAircraft ? -10 : -3, isAircraft ? 10 : 3) +
            360) %
          360;
        state.speed[index] = isAircraft
          ? Math.max(300, Math.min(950, state.speed[index] + random(-30, 30)))
          : Math.max(4, Math.min(45, state.speed[index] + random(-2, 2)));
        state.altitude[index] = isAircraft
          ? Math.max(
              1000,
              Math.min(13000, state.altitude[index] + random(-200, 200))
            )
          : 0;
        state.updatedAt[index] = now;
      }

      state.version += 1;
    },
  },
});

export const {
  addTrack,
  advanceFakeTracks,
  clearTracks,
  removeTrack,
  setTracks,
  updateTrack,
  upsertTrack,
} = tracksSlice.actions;

export const selectPackedTracks = (state: RootState) => state.tracks;
export const selectTrackIds = (state: RootState) => state.tracks.ids;
export const selectTrackTotal = (state: RootState) => state.tracks.ids.length;
export const selectTrackVersion = (state: RootState) => state.tracks.version;
export const selectTracks = (state: RootState) =>
  state.tracks.ids.map((_, index) => unpackTrack(state.tracks, index));
export const selectTrackById = (state: RootState, id: number) => {
  const index = state.tracks.idToIndex[id];

  return index === undefined ? undefined : unpackTrack(state.tracks, index);
};
export const selectTrackEntities = (state: RootState) => {
  const entities: Record<number, Track> = {};

  state.tracks.ids.forEach((id, index) => {
    entities[id] = unpackTrack(state.tracks, index);
  });

  return entities;
};

export const tracksReducer = tracksSlice.reducer;
