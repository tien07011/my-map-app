import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

import type { RootState } from "./store";

export interface MapViewport {
  bearing: number;
  center: [number, number];
  pitch: number;
  zoom: number;
}

const initialState: MapViewport = {
  bearing: 0,
  center: [105.8542, 21.0285],
  pitch: 0,
  zoom: 5,
};

const mapViewportSlice = createSlice({
  name: "mapViewport",
  initialState,
  reducers: {
    setMapViewport(_state, action: PayloadAction<MapViewport>) {
      return action.payload;
    },
  },
});

export const { setMapViewport } = mapViewportSlice.actions;

export const selectMapViewport = (state: RootState) => state.mapViewport;

export const mapViewportReducer = mapViewportSlice.reducer;
