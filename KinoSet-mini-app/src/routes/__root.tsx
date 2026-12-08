import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  Link,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Analytics } from "@vercel/analytics/react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "../components/Header";
import { BottomNav } from "../components/BottomNav";
import { AdminShortcut } from "../components/AdminShortcut";
import { StickyAd } from "../components/AdBanner";
import { I18nProvider } from "../lib/i18n";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground">
          Seans yakunlandi
        </p>
        <h1 className="font-display text-8xl leading-none text-foreground">404</h1>
        <div className="mx-auto mt-4 h-px w-16 bg-border" />
        <h2 className="mt-4 text-xl font-semibold">Sahifa topilmadi</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Bunday sahifa mavjud emas yoki o'chirilgan.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center rounded-md bg-telegram px-5 py-2.5 text-sm font-bold text-telegram-foreground"
          >
            Bosh sahifa
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="font-display text-xs uppercase tracking-[0.3em] text-muted-foreground">
          Texnik uzilish
        </p>
        <h1 className="mt-3 text-xl font-semibold">Xatolik yuz berdi</h1>
        <p className="mt-2 text-sm text-muted-foreground">Iltimos, qayta urinib ko'ring.</p>
        <div className="mt-6">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-md bg-telegram px-5 py-2.5 text-sm font-bold text-telegram-foreground"
          >
            Qayta urinish
          </button>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "KinoSet — Bosh sahifa" },
      { name: "description", content: "Eng so'nggi va mashhur kinolar bir joyda. KinoSet'da o'zbek tilida tomosha qiling." },
      { name: "theme-color", content: "#0a0a0a" },
      { property: "og:title", content: "KinoSet — Bosh sahifa" },
      { property: "og:description", content: "Eng so'nggi va mashhur kinolar bir joyda. KinoSet'da o'zbek tilida tomosha qiling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "KinoSet — Bosh sahifa" },
      { name: "twitter:description", content: "Eng so'nggi va mashhur kinolar bir joyda. KinoSet'da o'zbek tilida tomosha qiling." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/16ed8442-1d22-40ba-909c-3a01c87eace0/id-preview-faeae557--fa5d878d-e3a4-4eb0-938d-a7efdf636a53.lovable.app-1784738826806.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/16ed8442-1d22-40ba-909c-3a01c87eace0/id-preview-faeae557--fa5d878d-e3a4-4eb0-938d-a7efdf636a53.lovable.app-1784738826806.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://image.tmdb.org", crossOrigin: "" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "" },
      {
        rel: "stylesheet",
        href:
          "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Bebas+Neue&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" className="dark">
      <head>
        <HeadContent />
        <script src="https://telegram.org/js/telegram-web-app.js" async />
      </head>
      <body className="bg-background text-foreground">
        {children}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAdmin = pathname.startsWith("/admin");

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <AdminShortcut />
        <div className="bg-aurora" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        {!isAdmin && <Header />}
        <main className={isAdmin ? "" : "pb-20"}>
          <Outlet />
        </main>
        {!isAdmin && <StickyAd />}
        {!isAdmin && <BottomNav />}
      </I18nProvider>
    </QueryClientProvider>
  );
}
