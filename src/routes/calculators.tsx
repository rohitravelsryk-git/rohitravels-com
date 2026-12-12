import { createFileRoute } from "@tanstack/react-router";
import { queryOptions } from "@tanstack/react-query";
import { Calculator as CalcIcon } from "lucide-react";
import { getCalculatorsContent, CALCULATORS_DEFAULTS, type CalculatorsContent } from "@/lib/calculators.functions";
import { CalculatorsBoard, calculatorsQueryKey, useCalculatorsContent } from "@/components/CalculatorsBoard";

// Shipped wording, so the page still renders if the stored copy can't be read.
const shippedContent: CalculatorsContent = { ...CALCULATORS_DEFAULTS, updatedAt: "" };

export const calculatorsContentOptions = queryOptions({
  queryKey: calculatorsQueryKey,
  queryFn: () => getCalculatorsContent(),
});

export const Route = createFileRoute("/calculators")({
  head: () => ({
    meta: [
      { title: "Date Calculator — Rohi International Travels" },
      { name: "description", content: "Add/subtract days, calculate age or duration, and count days between two dates." },
      { property: "og:title", content: "Date Calculator — Rohi International Travels" },
      { property: "og:description", content: "Handy date tools for travel agents: add/subtract days, age & duration, day counter." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/calculators" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/calculators" }],
  }),
  loader: async ({ context }) => {
    // A failed settings read must not turn a public tool page into a server
    // error: fall back to the shipped wording and say so on the page.
    try {
      await context.queryClient.ensureQueryData(calculatorsContentOptions);
      return { degraded: false };
    } catch {
      context.queryClient.setQueryData(calculatorsQueryKey, shippedContent);
      return { degraded: true };
    }
  },
  component: CalculatorPage,
});

/**
 * Public shell for the Calculators page. The wording, tool names, order and
 * visibility all come from the admin panel's Calculators tab, so this route
 * renders whatever the admin currently has published.
 */
function CalculatorPage() {
  const { degraded } = Route.useLoaderData();
  const content = useCalculatorsContent();
  if (!content) return <div className="min-h-screen bg-background" />;

  return (
    <div className="rohi-public-page min-h-screen bg-white text-[#171717] animate-premium-fade">
      <section className="border-b border-black/10 bg-white text-[#171717]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-14">
          {content.eyebrow && (
            <div className="flex items-center gap-3 text-[#B83D2B]">
              <CalcIcon className="h-5 w-5" aria-hidden="true" />
              <span className="text-[12px] font-semibold tracking-[0.08em]">{content.eyebrow}</span>
            </div>
          )}
          <h1 className="mt-3 font-sans text-[36px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px] md:text-[52px]">{content.title}</h1>
          {content.intro && (
            <p className="mt-3 max-w-2xl max-w-2xl text-[15px] leading-7 text-[#555555] sm:text-base">{content.intro}</p>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FCEDEC] text-[#B83D2B]">
            <CalcIcon className="h-5 w-5" />
          </div>
          {(content.heading || content.subheading) && (
            <div>
              {content.heading && <h2 className="font-sans text-[26px] font-semibold tracking-[-0.03em] text-[#171717]">{content.heading}</h2>}
              {content.subheading && <p className="text-sm text-muted-foreground">{content.subheading}</p>}
            </div>
          )}
        </div>

        {degraded && (
          <div
            role="alert"
            className="mb-8 rounded-xl border border-booking-amber/40 bg-booking-canvas px-4 py-3 text-sm leading-[normal] text-foreground"
          >
            The saved wording for this page could not be read just now, so the tools are shown with their standard
            headings. Every calculator below works as normal.
          </div>
        )}

        <CalculatorsBoard content={content} />
      </section>
    </div>
  );
}
