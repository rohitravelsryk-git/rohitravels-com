import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { BriefcaseBusiness, ArrowUpRight } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { listServices } from "@/lib/fares.functions";
import { serviceImageFor } from "./index";

const servicesQuery = queryOptions({
  queryKey: ["inquiry-services"],
  queryFn: () => listServices(),
});

export const Route = createFileRoute("/our-services")({
  loader: ({ context }) => context.queryClient.ensureQueryData(servicesQuery),
  head: () => ({
    meta: [
      { title: "Our Services — Rohi International Travels" },
      {
        name: "description",
        content:
          "Explore all travel services offered by Rohi International Travels — flights, Umrah & Hajj, visas, hotels, transfers, discount vouchers and more.",
      },
      { property: "og:title", content: "Our Services — Rohi International Travels" },
      {
        property: "og:description",
        content:
          "A complete catalogue of travel solutions — tickets, Umrah, Hajj, visa, hotel, transport, insurance and group fares.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://rohitravels.com/our-services" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://rohitravels.com/our-services" }],
  }),

  component: ServicesPage,
  errorComponent: () => (
    <div className="min-h-screen bg-background px-4 py-16">
      <div className="mx-auto max-w-2xl rounded-2xl border border-destructive/20 bg-destructive/5 p-8 text-center">
        <h1 className="text-2xl font-black text-foreground">Travel services are temporarily unavailable</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">We could not reach our live database. Your services have not been removed. Please refresh shortly or contact Rohi International Travels.</p>
      </div>
    </div>
  ),
});

function ServicesPage() {
  const { data: services } = useSuspenseQuery(servicesQuery);
  const shouldReduceMotion = useReducedMotion();
  const items = services.length
    ? services
    : [{ id: "placeholder", label: "General Travel Services", sort_order: 0 }];

  return (
    <div className="min-h-screen bg-white text-[#171717]">
      <section className="border-b border-black/10 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-3xl"
          >
            <div className="flex items-center gap-2 text-[13px] font-semibold text-[#B83D2B]">
              <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
              Travel services
            </div>
            <h1 className="mt-4 text-[38px] font-semibold leading-[1.08] tracking-[-0.04em] text-[#111111] sm:text-[48px] md:text-[56px]">
              Travel support, <span className="text-[#E2553C]">all in one place.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] text-[#555555] sm:text-[17px]">
              From your first inquiry to touchdown — explore flight bookings, group fares, Umrah,
              visas, hotels, transfers and the travel essentials handled by Rohi.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-[#B83D2B]">Explore what we do</p>
            <h2 className="mt-1 text-[26px] font-semibold tracking-[-0.03em] text-[#111111] sm:text-[30px]">Our services</h2>
          </div>
          <p className="max-w-md text-[14px] leading-6 text-[#666666]">Choose a service to tell our team what you need.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((s, i) => {
            const img = s.photo_url || serviceImageFor(s.label);
            return (
              <motion.div
                key={s.id}
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.995 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                <Link
                  to="/inquiry"
                  search={{ service: s.label }}
                  className="group relative flex h-full min-h-[290px] flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-[0_4px_18px_rgba(0,0,0,0.045)] transition-[border-color,box-shadow] duration-200 hover:border-[#E2553C]/55 hover:shadow-[0_14px_34px_rgba(0,0,0,0.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2"
                >
                  <div className="relative aspect-[5/4] overflow-hidden bg-[#F5F5F5]">
                    <img
                      src={img}
                      alt={`Travel service: ${s.label}`}
                      loading="lazy"
                      width={800}
                      height={640}
                      decoding="async"
                      onError={(e) => {
                        const el = e.currentTarget;
                        if (!el.src.endsWith("/assets/agent-airplane-hero.jpg")) el.src = "/assets/agent-airplane-hero.jpg";
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
                    />
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/35 to-transparent" />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-[18px] font-semibold leading-snug tracking-[-0.02em] text-[#171717]">{s.label}</h3>
                    {s.description && (
                      <p className="mt-2 line-clamp-2 text-[14px] leading-6 text-[#666666]">{s.description}</p>
                    )}
                    <span className="mt-auto flex items-center justify-between pt-5 text-[14px] font-semibold text-[#B83D2B]">
                      <span>Enquire about this service</span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FCEDEC] text-[#B83D2B] transition-colors group-hover:bg-[#E2553C] group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col gap-5 rounded-2xl bg-[#171717] p-7 text-white sm:p-9 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[13px] font-semibold text-[#F29A86]">Need something else?</p>
            <h2 className="mt-2 text-[25px] font-semibold tracking-[-0.03em] sm:text-[30px]">Tell us what you have in mind.</h2>
            <p className="mt-2 max-w-xl text-[15px] leading-6 text-white/70">Share your travel requirements and our team will help you with the next step.</p>
          </div>
          <Link
            to="/inquiry"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md bg-[#C94B35] px-6 py-3 text-[14px] font-semibold text-white transition-colors hover:bg-[#A83B2B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#171717]"
          >
            Send Your Query <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
