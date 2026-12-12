import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { useChatPanelOpen } from "@/lib/chat-panel-state";

export function InquiryFab() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const chatOpen = useChatPanelOpen();
  const shouldReduceMotion = useReducedMotion();
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    setFooterVisible(false);
    const footer = document.querySelector("footer");
    if (!footer || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterVisible(Boolean(entry?.isIntersecting)),
      { rootMargin: "0px 0px 96px 0px", threshold: 0.01 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [pathname]);

  if (pathname.startsWith("/admin") || chatOpen || footerVisible) return null;

  return (
    <motion.div
      className="fixed bottom-5 right-5 z-[9990] print:hidden"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
    >
      <Link
        to="/inquiry"
        className="group inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#C94B35] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(201,75,53,0.24)] ring-1 ring-[#C94B35]/25 transition-[background-color,box-shadow] hover:bg-[#B83D2B] hover:shadow-[0_12px_30px_rgba(201,75,53,0.30)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C94B35] focus-visible:ring-offset-2"
        aria-label="Send your query"
      >
        <span className="whitespace-nowrap text-white">Send Your Query</span>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-white transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}
