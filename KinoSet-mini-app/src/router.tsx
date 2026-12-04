import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { FullScreenLoader } from "./components/Loaders";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultPendingComponent: () => <FullScreenLoader text="KinoSet" hint="Seans boshlanmoqda…" />,
    defaultPendingMs: 150,
    defaultPendingMinMs: 400,
  });

  return router;
};
