import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import brandCss from "../brand-system.css?url";
import brandMigrationCss from "../styles/brand-migration.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { WhatsAppWidget } from "../components/WhatsAppWidget";
import { WhatsAppDirectGate } from "../components/WhatsAppDirectDialog";
import { InquiryFab } from "../components/InquiryFab";
import { GlobalAnnouncement } from "../components/GlobalAnnouncement";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { AdminNotifications } from "../components/AdminNotifications";
import { GlobalMessageDialog } from "../components/GlobalMessageDialog";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-4">
      <div className="max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center shadow-[0_16px_48px_rgba(0,0,0,0.08)]">
        <h1 className="text-7xl font-semibold tracking-[-0.05em] text-[#C94B35]">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-[#171717]">Page not found</h2>
        <p className="mt-2 text-sm leading-6 text-[#666666]">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="rounded-md bg-[#C94B35] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A83B2B]"
          >
            Go home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="rounded-md border border-black/15 px-6 py-3 text-sm font-semibold text-[#171717] transition-colors hover:bg-[#F5F5F5]"
          >
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const isAdmin = router.state.location.pathname.startsWith("/admin");

  useEffect(() => {
    window.dispatchEvent(new Event("rohi:route-change"));
  }, [router.state.location.pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <RootDocument>
        <div id="route-root" className="min-h-screen">
          <SiteHeader />
          <AdminNotifications />
          <GlobalMessageDialog />
          <main id="route-content" className="min-h-0">
            <Outlet />
          </main>
          <SiteFooter />
          {!isAdmin && (
            <>
              <InquiryFab />
              <WhatsAppWidget />
            </>
          )}
          <GlobalAnnouncement />
          <WhatsAppDirectGate />
        </div>
      </RootDocument>
    </QueryClientProvider>
  );
}

function RootDocument({ children }: { children: ReactNode }) {
  useEffect(() => {
    const handleError = (error: ErrorEvent) => {
      reportLovableError(error.error || error.message);
    };
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      reportLovableError(event.reason);
    };
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);
    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, []);

  return (
    <html lang="en" translate="no" data-type="service">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="google" content="notranslate" />
        <meta name="page-type" content="service" />
        <meta name="site-kind" content="other" />
        <link rel="icon" type="image/png" href="/favicon.png" />
        <link rel="stylesheet" href={appCss} />
        <link rel="stylesheet" href={brandCss} />
        <link rel="stylesheet" href={brandMigrationCss} />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)" }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=Inter:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;700&display=swap" />
        <script type="module" src="/assets/moments/moments.js" />
        <HeadContent />
      </head>
      <body>
        <div id="app">{children}</div>
        <Scripts />
      </body>
    </html>
  );
}

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient;
}>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "google", content: "notranslate" },
      { name: "referrer", content: "strict-origin-when-cross-origin" },
      { name: "permissions-policy", content: "camera=(), microphone=(), geolocation=(self)" },
      { title: "Home | Rohi International Travels" },
      {
        name: "description",
        content: "Book premium group fares with Rohi International Travels. Elite travel solutions, smart ticketing support, and dependable service for professional travel agents.",
      },
      {
        name: "keywords",
        content: "travel agency, group fares, Rohi International Travels, cheap flights, ticketing agent, Pakistan travel, Umrah fares, airline tickets, B2B travel solutions",
      },
      { property: "og:title", content: "Home | Rohi International Travels" },
      {
        property: "og:description",
        content: "Book premium group fares and get elite ticketing support with Rohi International Travels. Your trusted partner for better fares since 1991.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});
