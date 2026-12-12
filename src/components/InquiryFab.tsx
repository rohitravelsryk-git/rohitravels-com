import { Link, useRouterState } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useChatPanelOpen } from "@/lib/chat-panel-state";

export function InquiryFab() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const chatOpen = useChatPanelOpen();
  const shouldReduceMotion = useReducedMotion();
  if (pathname.startsWith("/admin")) return null;
  if (chatOpen) return null;

  return (
    <motion.div
      className="fixed bottom-5 right-5 z-[9990] print:hidden"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to="/inquiry"
        className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#E2553C] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(226,85,60,0.24)] ring-1 ring-[#E2553C]/25 transition-[background-color,box-shadow] hover:bg-[#C94B35] hover:shadow-[0_12px_30px_rgba(226,85,60,0.30)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E2553C] focus-visible:ring-offset-2"
        aria-label="Send your query"
      >
        <span className="whitespace-nowrap text-white">Send Your Query</span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-white transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}
