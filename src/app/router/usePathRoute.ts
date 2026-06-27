import { useEffect, useState } from "react";

import { normalizeRoute, type AppRoute } from "./routes";

const getHashPath = () => {
  const hashPath = window.location.hash.replace(/^#/, "");

  return hashPath || window.location.pathname;
};

export const usePathRoute = () => {
  const [route, setRoute] = useState<AppRoute>(() =>
    normalizeRoute(getHashPath())
  );

  useEffect(() => {
    const updateRoute = () => {
      setRoute(normalizeRoute(getHashPath()));
    };

    window.addEventListener("hashchange", updateRoute);
    window.addEventListener("popstate", updateRoute);

    return () => {
      window.removeEventListener("hashchange", updateRoute);
      window.removeEventListener("popstate", updateRoute);
    };
  }, []);

  const navigate = (path: AppRoute) => {
    if (path === route) return;

    window.location.hash = path;
    setRoute(path);
  };

  return { navigate, route };
};
