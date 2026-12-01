import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getPsf } from "@/lib/fares.functions";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowRight,
  ChevronRight,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Plane,
  Users,
  X,
} from "lucide-react";
import {
  requestAgentLoginCode,
  resendAgentLoginCode,
  verifyAgentLoginCode,
  syncAgentProfile,
} from "@/lib/agent-otp.functions";
import { cleanAuthErrorMessage } from "@/lib/auth-error-cleanup";

const WA_COMMUNITY_URL = "https://chat.whatsapp.com/K295wuWsea1I5TP026UGqA";
const WA_SUPPORT_URL = "https://wa.me/923056622988?text=Hello%20Rohi%20Travels%20Desk%2C%20I%20need%20assistance%20logging%20in%20to%20my%20B2B%20Agent%20Account";
const HOTLINE_PHONE = "+92 305 6622988";
const HOTLINE_TEL = "tel:+923056622988";

export const Route = createFileRoute("/agent/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Agent Sign In — Rohi International Travels B2B Portal" },
      {
        name: "description",
        content:
          "Authorized B2B Agent Portal for Rohi International Travels. Access exclusive group fares, packages, and instant reservations.",
      },
      { property: "og:title", content: "Agent B2B Portal — Rohi International Travels" },
      { property: "og:description", content: "Sign in to your Rohi Travels B2B partner account." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { data: psfData } = useQuery({ queryKey: ["site-settings", "psf"], queryFn: () => getPsf() });
  const navigate = useNavigate();
  const router = useRouter();
  const requestCode = useServerFn(requestAgentLoginCode);
  const verifyCode = useServerFn(verifyAgentLoginCode);
  const resendCode = useServerFn(resendAgentLoginCode);
  const syncProfile = useServerFn(syncAgentProfile);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetEmailFocused, setResetEmailFocused] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [step, setStep] = useState<"password" | "code">("password");
  const [challenge, setChallenge] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("rohi_agent_login_email");
      if (savedEmail) {
        setEmail(savedEmail);
      }
    } catch {
      // ignore
    }
  }, []);

  async function sendPasswordReset(e?: React.FormEvent) {
    if (e) e.preventDefault();
    const targetEmail = (resetEmail.trim() || email.trim()).toLowerCase();
    if (!targetEmail) {
      setErr("Please write your registered email address first.");
      return;
    }
    setBusy(true);
    setErr(null);
    setNote(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/agent/reset-password`,
      });
      if (error) {
        setErr(cleanAuthErrorMessage(error, "Unable to send password reset email. Please try again."));
        return;
      }
      setNote("If an account exists for this email, password reset instructions have been sent. Please check your inbox and spam folder.");
      setShowForgotModal(false);
    } catch (resetError) {
      setErr(cleanAuthErrorMessage(resetError, "Unable to send password reset email. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setNote(null);
    const trimmedEmail = email.trim().toLowerCase();

    try {
      if (rememberMe) {
        try {
          localStorage.setItem("rohi_agent_login_email", trimmedEmail);
        } catch {}
      } else {
        try {
          localStorage.removeItem("rohi_agent_login_email");
        } catch {}
      }

      const res = await requestCode({ data: { email: trimmedEmail, password } });
      if (!res.ok) {
        setErr(cleanAuthErrorMessage(res.error, "Unable to sign in. Please verify your email and password."));
        return;
      }

      if (!(res as any).skipMfa) {
        setChallenge((res as any).challenge || "");
        setMaskedEmail((res as any).maskedEmail || "");
        setStep("code");
        setNote(
          (res as any).sent
            ? `Verification code sent to ${(res as any).maskedEmail}.`
            : "Code created, but the email could not be delivered. Contact priority desk."
        );
        return;
      }

      const session = (res as any).session;
      if (!session?.access_token || !session?.refresh_token) {
        setErr("Sign-in was verified, but a secure session could not be created. Please try again.");
        return;
      }

      const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
        access_token: session.access_token,
        refresh_token: session.refresh_token,
      });
      if (sessionError || !sessionData.user) {
        setErr(cleanAuthErrorMessage(sessionError, "Unable to establish your session. Please try again."));
        return;
      }

      try {
        await syncProfile({ data: { email: trimmedEmail, userId: sessionData.user.id } });
      } catch (profileErr) {
        console.warn("syncProfile failed, continuing:", profileErr);
      }

      const { data: agent, error: agentLookupError } = await (supabase as any).from("registered_agents")
        .select("status")
        .eq("auth_user_id", sessionData.user.id)
        .maybeSingle();

      if (agentLookupError) {
        console.warn("Agent status lookup failed after authentication:", agentLookupError);
      }
      if (agent?.status === "suspended") {
        await supabase.auth.signOut();
        setErr("Your agency account has been suspended. Please contact the priority partner desk.");
        return;
      }

      await router.invalidate();
      await navigate({ to: "/agent/fares" });
    } catch (e2) {
      setErr(cleanAuthErrorMessage(e2, "Unable to sign in. Please verify your connection and try again."));
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const res = await verifyCode({ data: { challenge, code: code.trim() } });
      if (!res.ok) {
        const errorText = cleanAuthErrorMessage(res.error, "Verification failed. Please try again.");
        setErr(errorText);
        if (/again/i.test(errorText)) {
          setStep("password");
          setCode("");
        }
        return;
      }
      if (!res.session?.access_token || !res.session?.refresh_token) {
        setErr("Your email was verified, but a secure session could not be created. Please sign in again.");
        setStep("password");
        return;
      }
      const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
        access_token: res.session.access_token,
        refresh_token: res.session.refresh_token,
      });
      if (sessionError || !sessionData.user) {
        setErr(cleanAuthErrorMessage(sessionError, "Unable to establish your verified session. Please try again."));
        return;
      }
      try {
        await syncProfile({ data: { email: email.trim().toLowerCase(), userId: sessionData.user.id } });
      } catch (profileErr) {
        console.warn("syncProfile failed, continuing:", profileErr);
      }
      await router.invalidate();
      navigate({ to: "/agent/fares" });
    } catch (e2) {
      setErr(cleanAuthErrorMessage(e2, "Verification error. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-[#1C1917] flex flex-col font-sans selection:bg-[#D97757] selection:text-white">
      {/* Header — subsesastatickets.com style with Rohi Warm Clay branding */}
      <header className="sticky top-0 z-30 w-full bg-white border-b border-[#E7E5E4] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Left: Brand Logo & Navigation Links */}
          <div className="flex items-center gap-6 lg:gap-8">
            <Link to="/" className="flex items-center gap-3 group" aria-label="Rohi International Travels">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#D97757] text-white shadow-sm transition-transform group-hover:scale-105">
                <Plane className="h-6 w-6 -rotate-12" />
              </span>
              <div className="leading-tight">
                <span className="block font-serif text-xl sm:text-2xl font-bold tracking-tight text-[#141413]">
                  Rohi <span className="text-[#D97757]">Travels</span>
                </span>
                <span className="block text-[9px] font-bold uppercase tracking-[.24em] text-[#78716C]">
                  B2B Agent Portal
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#1C1917]">
              <Link to="/agent/fares" className="hover:text-[#D97757] transition-colors">
                Group Tickets
              </Link>
              <a href="/#services" className="hover:text-[#D97757] transition-colors">
                Umrah & Hajj
              </a>
              <Link to="/contact-us" className="hover:text-[#D97757] transition-colors">
                Contact Us
              </Link>
            </nav>
          </div>

          {/* Right: Quick actions & hotline */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Home Link */}
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold text-[#1C1917] hover:text-[#D97757] transition-colors"
              title="Return to Rohi Travels Homepage"
            >
              <Home className="h-4 w-4" />
              <span className="hidden md:inline">Home</span>
            </Link>

            {/* WhatsApp Community Link */}
            <a
              href={WA_COMMUNITY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-600 hover:text-white transition-all shadow-xs"
              title="Join Rohi Travels WhatsApp Community for live fare alerts"
            >
              <Users className="h-3.5 w-3.5 text-emerald-600" />
              <span className="hidden sm:inline">WhatsApp Community</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>

            {/* Hotline (Hidden on small mobile) */}
            <a
              href={HOTLINE_TEL}
              className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#78716C] hover:text-[#1C1917] transition-colors"
              title="Rohi Travels Helpline"
            >
              <Phone className="h-3.5 w-3.5 text-[#D97757]" />
              <span className="font-semibold text-[#1C1917]">{HOTLINE_PHONE}</span>
            </a>

            {/* Active Sign In Button */}
            <span className="inline-flex items-center px-3.5 py-2 rounded-lg bg-[#FAF9F5] border border-[#E7E5E4] text-xs sm:text-sm font-semibold text-[#D97757]">
              Sign In
            </span>

            {/* Register Button */}
            {!psfData?.registrationHidden ? (
              <Link
                to="/agent/register"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#141413] text-white hover:bg-[#D97757] text-xs sm:text-sm font-semibold transition-colors shadow-xs"
              >
                <span>Register</span>
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {/* Main Hero & Login Section — subsesastatickets.com main_back style */}
      <section
        className="relative flex-1 flex items-center justify-center py-16 sm:py-24 md:py-28 px-4 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: "url('/assets/login-hero-bg.jpg')",
        }}
      >
        {/* Subtle dark backdrop overlay to ensure contrast and readability */}
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />

        <div className="relative z-10 w-full max-w-xl mx-auto">
          {/* Card Container — subsesastatickets style */}
          <div className="bg-white rounded-lg shadow-[0px_10px_60px_0px_rgba(20,20,19,0.22)] border border-[#E7E5E4] px-6 py-8 sm:px-12 sm:py-12">
            
            {/* Status & Error Alerts */}
            {note && (
              <div role="status" className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm text-emerald-800 leading-relaxed">
                {note}
              </div>
            )}

            {err && (
              <div role="alert" className="mb-6 rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm text-rose-800 leading-relaxed">
                {err}
              </div>
            )}

            {step === "password" ? (
              <div>
                {/* Form Title & Subtitle */}
                <div className="mb-6 sm:mb-8">
                  <h1 className="text-2xl sm:text-[28px] font-semibold text-[#1C1917] tracking-tight">
                    Welcome back
                  </h1>
                  <p className="mt-2 text-sm text-[#78716C]">
                    Don't have an account yet?{" "}
                    {!psfData?.registrationHidden ? (
                      <Link to="/agent/register" className="text-[#D97757] font-semibold hover:underline">
                        Sign up for free
                      </Link>
                    ) : (
                      <a
                        href="https://wa.me/923056622988?text=Hello%20Rohi%20Travels%2C%20I%20want%20to%20register%20my%20agency%20for%20the%20B2B%20Agent%20Portal"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#D97757] font-semibold hover:underline"
                      >
                        Contact desk to register
                      </a>
                    )}
                  </p>
                </div>

                <form onSubmit={submit} className="space-y-5">
                  {/* Floating Label: Email (GoTrip / subsesastatickets style) */}
                  <div className="relative flex flex-col justify-center rounded-md border border-[#E7E5E4] bg-white transition-all focus-within:border-[#D97757] focus-within:ring-2 focus-within:ring-[#D97757]/20 min-h-[66px] px-4 pt-4 pb-1">
                    <label
                      htmlFor="agent-email"
                      className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
                        email || emailFocused
                          ? "top-2 text-[11px] font-medium text-[#78716C]"
                          : "top-1/2 -translate-y-1/2 text-sm text-[#78716C]"
                      }`}
                    >
                      Email
                    </label>
                    <input
                      id="agent-email"
                      type="email"
                      autoComplete="username"
                      required
                      value={email}
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#1C1917] font-normal outline-none pt-2"
                    />
                  </div>

                  {/* Floating Label: Password (GoTrip / subsesastatickets style) */}
                  <div className="relative flex flex-col justify-center rounded-md border border-[#E7E5E4] bg-white transition-all focus-within:border-[#D97757] focus-within:ring-2 focus-within:ring-[#D97757]/20 min-h-[66px] px-4 pt-4 pb-1">
                    <label
                      htmlFor="agent-password"
                      className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
                        password || passwordFocused
                          ? "top-2 text-[11px] font-medium text-[#78716C]"
                          : "top-1/2 -translate-y-1/2 text-sm text-[#78716C]"
                      }`}
                    >
                      Password
                    </label>
                    <input
                      id="agent-password"
                      type={showPw ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      minLength={6}
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-transparent text-sm text-[#1C1917] font-normal outline-none pt-2 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#78716C] hover:text-[#1C1917] transition-colors p-1"
                      aria-label={showPw ? "Hide password" : "Show password"}
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Submit Button — subsesastatickets style */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full h-14 rounded-md bg-[#D97757] hover:bg-[#c66748] text-white font-medium text-base shadow-sm transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60"
                    >
                      {busy ? "Signing In..." : "Login"}
                    </button>
                  </div>

                  {/* Forgot Password Link */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setShowForgotModal(true);
                        setErr(null);
                      }}
                      className="text-sm text-[#1C1917] hover:text-[#D97757] transition-colors font-normal cursor-pointer"
                    >
                      Forgot your password?
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              /* OTP Verification Step */
              <div>
                <div className="mb-6">
                  <h2 className="text-xl sm:text-2xl font-semibold text-[#1C1917]">
                    Security Verification
                  </h2>
                  <p className="mt-1 text-sm text-[#78716C]">
                    Enter the 6-digit code sent to <span className="font-semibold text-[#1C1917]">{maskedEmail || "your email"}</span>.
                  </p>
                </div>

                <form onSubmit={submitCode} className="space-y-5">
                  <div className="relative flex flex-col justify-center rounded-md border border-[#E7E5E4] bg-white transition-all focus-within:border-[#D97757] focus-within:ring-2 focus-within:ring-[#D97757]/20 min-h-[66px] px-4 py-2">
                    <label htmlFor="agent-code" className="text-[11px] font-medium text-[#78716C]">
                      6-Digit Security Code
                    </label>
                    <input
                      id="agent-code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      autoFocus
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="••••••"
                      className="w-full bg-transparent text-center font-mono text-2xl tracking-[.4em] text-[#1C1917] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy || code.length < 6}
                    className="w-full h-14 rounded-md bg-[#141413] hover:bg-[#D97757] text-white font-medium text-base shadow-sm transition-colors flex items-center justify-center cursor-pointer disabled:opacity-50"
                  >
                    {busy ? "Verifying..." : "Verify & Enter Portal"}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStep("password");
                        setCode("");
                        setErr(null);
                      }}
                      className="text-[#78716C] hover:text-[#1C1917] hover:underline"
                    >
                      ← Back to password
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setErr(null);
                        try {
                          const r = await resendCode({ data: { challenge } });
                          if (r.ok) {
                            setChallenge(r.challenge);
                            setNote(`New verification code delivered to ${r.maskedEmail}.`);
                          } else {
                            setErr(cleanAuthErrorMessage(r.error, "Failed to resend code. Please try signing in again."));
                          }
                        } catch (e2) {
                          setErr(cleanAuthErrorMessage(e2, "Failed to resend code. Please try signing in again."));
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="font-semibold text-[#D97757] hover:underline disabled:opacity-50"
                    >
                      Resend code
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Quick WhatsApp Support Row */}
            <div className="mt-8 pt-6 border-t border-[#E7E5E4] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#78716C]">
              <a
                href={WA_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-emerald-700 hover:text-emerald-800 font-medium"
              >
                <Users className="h-4 w-4" />
                <span>Join B2B WhatsApp Community</span>
              </a>

              <a
                href={WA_SUPPORT_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#D97757] font-medium"
              >
                <MessageCircle className="h-4 w-4 text-[#D97757]" />
                <span>Helpline: {HOTLINE_PHONE}</span>
              </a>
            </div>

          </div>
        </div>

        {/* Forgot Password Modal — subsesastatickets.com style */}
        {showForgotModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full overflow-hidden border border-[#E7E5E4]">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-[#E7E5E4]">
                <h3 className="text-lg font-semibold text-[#1C1917]">
                  Write your email address.
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="text-[#78716C] hover:text-[#1C1917] p-1 rounded-md transition-colors"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={sendPasswordReset} className="p-6 space-y-5">
                <div className="relative flex flex-col justify-center rounded-md border border-[#E7E5E4] bg-white transition-all focus-within:border-[#D97757] focus-within:ring-2 focus-within:ring-[#D97757]/20 min-h-[66px] px-4 pt-4 pb-1">
                  <label
                    htmlFor="reset-email"
                    className={`absolute left-4 transition-all duration-200 pointer-events-none select-none ${
                      resetEmail || resetEmailFocused
                        ? "top-2 text-[11px] font-medium text-[#78716C]"
                        : "top-1/2 -translate-y-1/2 text-sm text-[#78716C]"
                    }`}
                  >
                    Email
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onFocus={() => setResetEmailFocused(true)}
                    onBlur={() => setResetEmailFocused(false)}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full bg-transparent text-sm text-[#1C1917] font-normal outline-none pt-2"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-14 rounded-md bg-[#D97757] hover:bg-[#c66748] text-white font-medium text-base shadow-sm transition-colors flex items-center justify-center cursor-pointer disabled:opacity-60"
                >
                  {busy ? "Sending..." : "Send Me Password"}
                </button>
              </form>
            </div>
          </div>
        )}
      </section>

      {/* Footer — subsesastatickets.com style with Rohi Warm Clay branding */}
      <footer className="w-full bg-[#141413] text-[#FAF9F5] pt-12 pb-8 border-t border-[#262624]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-[#262624]">
            {/* Col 1: Brand Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D97757] text-white shadow-sm">
                  <Plane className="h-5 w-5 -rotate-12" />
                </span>
                <span className="font-serif text-xl font-bold text-white">
                  Rohi <span className="text-[#D97757]">Travels</span>
                </span>
              </div>
              <p className="text-xs text-[#A8A29E] leading-relaxed">
                Authorized consolidated B2B travel distributor. Exclusive airline group allocations, Umrah packages, and real-time confirmations.
              </p>
            </div>

            {/* Col 2: Company */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Company</h4>
              <ul className="space-y-2.5 text-xs text-[#A8A29E]">
                <li><Link to="/" className="hover:text-white transition-colors">Home</Link></li>
                <li><Link to="/agent/login" className="hover:text-white transition-colors text-white font-medium">Sign In</Link></li>
                {!psfData?.registrationHidden ? (
                  <li><Link to="/agent/register" className="hover:text-white transition-colors">Register Agency</Link></li>
                ) : null}
                <li><Link to="/contact-us" className="hover:text-white transition-colors">Contact Us</Link></li>
              </ul>
            </div>

            {/* Col 3: Services */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Services</h4>
              <ul className="space-y-2.5 text-xs text-[#A8A29E]">
                <li><a href="/#services" className="hover:text-white transition-colors">Umrah & Hajj Groups</a></li>
                <li><Link to="/agent/fares" className="hover:text-white transition-colors">Gulf & Middle East Groups</Link></li>
                <li><Link to="/agent/fares" className="hover:text-white transition-colors">Domestic Group Fares</Link></li>
                <li><Link to="/contact-us" className="hover:text-white transition-colors">Visit Visas & Hotel Stays</Link></li>
              </ul>
            </div>

            {/* Col 4: Community & Desk */}
            <div>
              <h4 className="text-sm font-semibold text-white mb-4">Support & Community</h4>
              <div className="space-y-3 text-xs text-[#A8A29E]">
                <p>Helpline: <a href={HOTLINE_TEL} className="text-white hover:text-[#D97757] font-semibold">{HOTLINE_PHONE}</a></p>
                <a
                  href={WA_COMMUNITY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-900/60 border border-emerald-700/60 text-emerald-200 hover:bg-emerald-800 text-xs font-medium transition-colors"
                >
                  <Users className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Join WhatsApp Community</span>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#78716C]">
            <p>© {new Date().getFullYear()} Rohi International Travels. All rights reserved.</p>
            <p className="text-[11px]">B2B Agent Portal · Authorized Partner Network</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
