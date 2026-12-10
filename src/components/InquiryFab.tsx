import { Link, useRouterState } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { useChatPanelOpen } from "@/lib/chat-panel-state";

export function InquiryFab() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const chatOpen = useChatPanelOpen();
  if (pathname.startsWith("/admin")) return null;
  if (chatOpen) return null;

  // The query action takes the original bottom-right WhatsApp position.
  return (
    <div className="fixed bottom-5 right-5 z-[9990] print:hidden">
      <Link
        to="/contact-us"
        className="group relative inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#E2553C] px-5 text-sm font-semibold text-white shadow-xl ring-1 ring-[#E2553C]/30 transition hover:scale-[1.03] hover:bg-[#c94732] hover:shadow-2xl active:scale-[0.98]"
        aria-label="Send your query"
      >
        <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#E2553C]/35" />
        <Sparkles className="h-5 w-5 shrink-0 text-white" />
        <span className="whitespace-nowrap text-white">Send your query</span>
      </Link>
    </div>
  );
}

