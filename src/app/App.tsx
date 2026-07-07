import "../App.css";
import "../index.css";

import { useState } from "react";

import MemoryMonitor from "../components/MemoryMonitor.tsx";
import CanvasOverlayDemo from "../demos/canvas-overlay/CanvasOverlayDemo.tsx";
import MapLibreLayerDemo from "../demos/maplibre-layer/MapLibreLayerDemo.tsx";
import { DEFAULT_TRACK_COUNT } from "../demos/shared/demoConfig.ts";
import DemoShell from "./DemoShell.tsx";
import { routes } from "./router/routes.ts";
import { usePathRoute } from "./router/usePathRoute.ts";

function App() {
  const { navigate, route } = usePathRoute();
  const [trackCount, setTrackCount] = useState(DEFAULT_TRACK_COUNT);

  return (
    <DemoShell
      activeRoute={route}
      onNavigate={navigate}
      onTrackCountChange={setTrackCount}
      trackCount={trackCount}
    >
      {route === routes.canvasOverlay ? (
        <CanvasOverlayDemo trackCount={trackCount} />
      ) : (
        <MapLibreLayerDemo trackCount={trackCount} />
      )}
      <MemoryMonitor />
    </DemoShell>
  );
}

export default App;
