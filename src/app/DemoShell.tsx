import type { ReactNode } from "react";

import { TRACK_COUNT_OPTIONS } from "../demos/shared/demoConfig";
import type { AppRoute } from "./router/routes";
import { routeItems } from "./router/routes";

interface DemoShellProps {
  activeRoute: AppRoute;
  children: ReactNode;
  onNavigate: (path: AppRoute) => void;
  onTrackCountChange: (count: number) => void;
  trackCount: number;
}

export default function DemoShell({
  activeRoute,
  children,
  onNavigate,
  onTrackCountChange,
  trackCount,
}: DemoShellProps) {
  return (
    <div className="demo-shell">
      <label className="track-count-control">
        <span>Số track</span>
        <select
          onChange={(event) => onTrackCountChange(Number(event.target.value))}
          value={trackCount}
        >
          {TRACK_COUNT_OPTIONS.map((count) => (
            <option key={count} value={count}>
              {count.toLocaleString("vi-VN")}
            </option>
          ))}
        </select>
      </label>
      <nav className="demo-nav" aria-label="Track render demos">
        {routeItems.map((item) => (
          <button
            className={item.path === activeRoute ? "active" : ""}
            key={item.path}
            onClick={() => onNavigate(item.path)}
            type="button"
          >
            {item.label}
          </button>
        ))}
      </nav>
      <main className="demo-main">{children}</main>
    </div>
  );
}
