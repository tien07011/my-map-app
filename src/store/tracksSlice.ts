import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { Track } from "../models/track.model";
import { updateFakeAircraftTracks } from "../utils/fakeAircraftTracks";

interface TracksState {
  items: Track[];
}

const initialState: TracksState = {
  items: [],
};

const tracksSlice = createSlice({
  name: "tracks",
  initialState,
  reducers: {
    setTracks(state, action: PayloadAction<Track[]>) {
      state.items = action.payload;
    },
    addTrack(state, action: PayloadAction<Track>) {
      state.items.push(action.payload);
    },
    updateTrack(state, action: PayloadAction<Track>) {
      const index = state.items.findIndex((track) => track.id === action.payload.id);

      if (index !== -1) {
        state.items[index] = action.payload;
      }
    },
    upsertTrack(state, action: PayloadAction<Track>) {
      const index = state.items.findIndex((track) => track.id === action.payload.id);

      if (index === -1) {
        state.items.push(action.payload);
        return;
      }

      state.items[index] = action.payload;
    },
    removeTrack(state, action: PayloadAction<Track["id"]>) {
      state.items = state.items.filter((track) => track.id !== action.payload);
    },
    clearTracks(state) {
      state.items = [];
    },
    advanceFakeTracks(state) {
      state.items = updateFakeAircraftTracks(state.items);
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

export const tracksReducer = tracksSlice.reducer;
