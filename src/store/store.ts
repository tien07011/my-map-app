import { configureStore } from "@reduxjs/toolkit";

import { mapViewportReducer } from "./mapViewportSlice";
import { tracksReducer } from "./tracksSlice";

export const store = configureStore({
  reducer: {
    mapViewport: mapViewportReducer,
    tracks: tracksReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: false,
    }),
  devTools: false,
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
