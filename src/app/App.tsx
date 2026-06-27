import "../App.css";
import "../index.css";

import MemoryMonitor from "../components/MemoryMonitor.tsx";
import CanvasOverlayDemo from "../demos/canvas-overlay/CanvasOverlayDemo.tsx";
import MapLibreLayerDemo from "../demos/maplibre-layer/MapLibreLayerDemo.tsx";
import DemoShell from "./DemoShell.tsx";
import { routes } from "./router/routes.ts";
import { usePathRoute } from "./router/usePathRoute.ts";

function App() {
  const { navigate, route } = usePathRoute();

  return (
    <DemoShell activeRoute={route} onNavigate={navigate}>
      {route === routes.canvasOverlay ? (
        <CanvasOverlayDemo />
      ) : (
        <MapLibreLayerDemo />
      )}
      <MemoryMonitor />
    </DemoShell>
  );
}

export default App;
