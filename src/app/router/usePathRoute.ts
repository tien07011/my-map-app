import { useEffect, useState } from "react";

import { normalizeRoute, type AppRoute } from "./routes";

export const usePathRoute = () => {
  const [route, setRoute] = useState<AppRoute>(() =>
    normalizeRoute(window.location.pathname)
  );

  useEffect(() => {
    const updateRoute = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };

    window.addEventListener("popstate", updateRoute);

    return () => {
      window.removeEventListener("popstate", updateRoute);
    };
  }, []);

  const navigate = (path: AppRoute) => {
    if (path === route) return;

    window.history.pushState(null, "", path);
    setRoute(path);
  };

  return { navigate, route };
};
