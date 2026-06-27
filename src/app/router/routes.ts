export const routes = {
  maplibreLayer: "/maplibre-layer",
  canvasOverlay: "/canvas-overlay",
} as const;

export type AppRoute = (typeof routes)[keyof typeof routes];

export const routeItems = [
  {
    path: routes.maplibreLayer,
    label: "MapLibre layer",
  },
  {
    path: routes.canvasOverlay,
    label: "Canvas overlay",
  },
] as const;

export const normalizeRoute = (pathname: string): AppRoute => {
  if (pathname === routes.canvasOverlay) return routes.canvasOverlay;

  return routes.maplibreLayer;
};
