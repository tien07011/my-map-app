import type { ReactNode } from "react";

import type { AppRoute } from "./router/routes";
import { routeItems } from "./router/routes";

interface DemoShellProps {
  activeRoute: AppRoute;
  children: ReactNode;
  onNavigate: (path: AppRoute) => void;
}

export default function DemoShell({
  activeRoute,
  children,
  onNavigate,
}: DemoShellProps) {
  return (
    <div className="demo-shell">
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
