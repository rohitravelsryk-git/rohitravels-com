import { createFileRoute } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { LatestUpdatesFeed } from "@/components/LatestUpdatesFeed";

export const Route = createFileRoute("/latest-updates")({
  head: () => ({
    meta: [
      { title: "Latest Updates | Rohi International Travels" },
      {
        name: "description",
        content:
          "All the latest group fare updates, seat availability and announcements from Rohi International Travels.",
      },
      { property: "og:title", content: "Latest Updates | Rohi International Travels" },
      {
        property: "og:description",
        content: "Live group fare announcements and seat availability updates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UpdatesPage,
});

function UpdatesPage() {
  return (
    <main className="rohi-public-page min-h-screen bg-white text-[#171717] font-sans relative animate-premium-fade">
      {/* Hero Header */}
      <div className="border-b border-black/10 bg-white py-12 text-[#171717] mt-[-1px] sm:py-14">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center gap-3 text-[#B83D2B]">
            <Bell className="h-6 w-6" />
            <span className="text-[12px] font-semibold tracking-[0.08em]">Updates &amp; News</span>
          </div>
          <h1 className="mt-3 font-sans text-[36px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px] md:text-[52px]">Latest Updates</h1>
          <p className="mt-3 max-w-2xl text-[#555555]">
            Stay informed with the latest news and media from Rohi Travels
          </p>
        </div>
      </div>

      <LatestUpdatesFeed />
    </main>
  );
}
