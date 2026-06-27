import {
  createEntityAdapter,
  createSlice,
} from "@reduxjs/toolkit";

import type { Track } from "../models/track.model";
import type { RootState } from "./store";

const random = (min: number, max: number) =>
  Math.random() * (max - min) + min;

const tracksAdapter = createEntityAdapter<Track>();

const initialState = tracksAdapter.getInitialState();

const advanceTrack = (track: Track) => {
  const isAircraft = track.type === "aircraft";
  const distance = track.speed / 3600 / (isAircraft ? 30 : 6);
  const rad = (track.heading * Math.PI) / 180;

  track.lat += Math.cos(rad) * distance;
  track.lng += Math.sin(rad) * distance;
  track.heading =
    (track.heading + random(isAircraft ? -10 : -3, isAircraft ? 10 : 3) + 360) %
    360;
  track.speed = isAircraft
    ? Math.max(300, Math.min(950, track.speed + random(-30, 30)))
    : Math.max(4, Math.min(45, track.speed + random(-2, 2)));
  track.altitude = isAircraft
    ? Math.max(1000, Math.min(13000, track.altitude + random(-200, 200)))
    : 0;
  track.updatedAt = Date.now();
};

const tracksSlice = createSlice({
  name: "tracks",
  initialState,
  reducers: {
    setTracks: tracksAdapter.setAll,
    addTrack: tracksAdapter.addOne,
    updateTrack: tracksAdapter.setOne,
    upsertTrack: tracksAdapter.upsertOne,
    removeTrack: tracksAdapter.removeOne,
    clearTracks: tracksAdapter.removeAll,
    advanceFakeTracks(state) {
      for (const id of state.ids) {
        const track = state.entities[id];

        if (track) {
          advanceTrack(track);
        }
      }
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

export const {
  selectAll: selectTracks,
  selectById: selectTrackById,
  selectEntities: selectTrackEntities,
  selectIds: selectTrackIds,
  selectTotal: selectTrackTotal,
} = tracksAdapter.getSelectors((state: RootState) => state.tracks);

export const tracksReducer = tracksSlice.reducer;
