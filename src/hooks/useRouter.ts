import { useCallback, useEffect, useState } from "react";
import type { AppRoute } from "../types";

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: "/",
  practice: "/practice",
  progress: "/progress",
  settings: "/settings",
};

const ROUTE_TITLES: Record<AppRoute, string> = {
  home: "Trang chủ — Vật Lý Đại Cương A1",
  practice: "Luyện tập — Vật Lý Đại Cương A1",
  progress: "Tiến độ — Vật Lý Đại Cương A1",
  settings: "Cài đặt — Vật Lý Đại Cương A1",
};

function parseRouteFromLocation(): AppRoute {
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith("/settings") || hash.includes("settings")) {
    return "settings";
  }
  if (path.startsWith("/progress") || hash.includes("progress")) {
    return "progress";
  }
  if (path.startsWith("/practice") || hash.includes("practice")) {
    return "practice";
  }
  return "home";
}

export function useRouter() {
  const [route, setRoute] = useState<AppRoute>(parseRouteFromLocation);

  useEffect(() => {
    document.title = ROUTE_TITLES[route];
  }, [route]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRouteFromLocation());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetPath = ROUTE_PATHS[nextRoute];
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ route: nextRoute }, "", targetPath);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  return { route, navigate };
}
