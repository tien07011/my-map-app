import { configureStore } from "@reduxjs/toolkit";

import { mapViewportReducer } from "./mapViewportSlice";
import { tracksReducer } from "./tracksSlice";

export const store = configureStore({
  reducer: {
    mapViewport: mapViewportReducer,
    tracks: tracksReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
