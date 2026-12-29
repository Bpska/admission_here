"use client";

import { SignInPrompt } from "@/components/auth/SignInPrompt";
import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useCollegeComparison } from "@/components/public/CollegeComparison";
import { AiCounselorIcon } from "@/components/ai/AiCounselorIcon";
import {
  Sparkles,
  X,
  Send,
  User,
  SlidersHorizontal,
  ChevronDown,
  MapPin,
  GraduationCap,
  Building2,
  BriefcaseBusiness,
  Stethoscope,
  Award,
  RotateCcw,
  Cog,
  HeartPulse,
  Pill,
  Wrench,
  Compass,
} from "lucide-react";

import type { PublicExamSummary } from "@/lib/public-site-data";

interface AiCounselorDrawerProps {
  open: boolean;
  onClose: () => void;
  exams?: PublicExamSummary[];
  variant?: "popup" | "drawer";
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

const GUEST_FREE_CHAT_LIMIT = 6;

const INITIAL_MESSAGE: Message = {
  role: "assistant",
  content:
    "Hi! Choose a quick suggestion below or ask me about any college, course fees, placements, or cutoffs.",
};

const QUICK_SUGGESTIONS = [
  {
    id: "engg-bbsr",
    title: "Best Engineering in BBSR",
    subtitle: "Top B.Tech colleges & fees",
    prompt: "Best engineering colleges in Bhubaneswar with fees and placements",
    icon: Cog,
    tone: "text-blue-700 bg-blue-50 border-blue-200/80",
  },
  {
    id: "diploma-bbsr",
    title: "Best Diploma in BBSR",
    subtitle: "Polytechnic & diploma colleges",
    prompt: "Best diploma and polytechnic colleges in Bhubaneswar with fees",
    icon: Wrench,
    tone: "text-sky-700 bg-sky-50 border-sky-200/80",
  },
  {
    id: "bsc-nursing",
    title: "B.Sc Nursing Guideline",
    subtitle: "Eligibility, fees & top colleges",
    prompt: "B.Sc Nursing admission guideline, eligibility, fees, and top nursing colleges in Odisha",
    icon: HeartPulse,
    tone: "text-rose-700 bg-rose-50 border-rose-200/80",
  },
  {
    id: "pharmacy-odisha",
    title: "Pharmacy Colleges in Odisha",
    subtitle: "B.Pharm & D.Pharm fees",
    prompt: "Best B.Pharm and D.Pharm pharmacy colleges in Odisha with fees",
    icon: Pill,
    tone: "text-teal-700 bg-teal-50 border-teal-200/80",
  },
  {
    id: "ojee-guide",
    title: "OJEE & Lateral Entry",
    subtitle: "Counselling & rank cutoffs",
    prompt: "OJEE counselling guidelines, JEE Main rank rules, and B.Tech lateral entry in Odisha",
    icon: Compass,
    tone: "text-amber-700 bg-amber-50 border-amber-200/80",
  },
  {
    id: "bscc-odisha",
    title: "Bihar Scholarship Colleges",
    subtitle: "BSCC approved campuses",
    prompt: "Best colleges in Odisha supporting Bihar Student Credit Card (BSCC) scholarship",
    icon: Award,
    tone: "text-orange-700 bg-orange-50 border-orange-200/80",
  },
  {
    id: "odisha",
    title: "Top Colleges in Odisha",
    subtitle: "Fees, NIRF rank & cutoffs",
    prompt: "Top colleges in Odisha with fees and NIRF rank",
    icon: MapPin,
    tone: "text-blue-600 bg-blue-50 border-blue-200/80",
  },
  {
    id: "cse",
    title: "B.Tech CSE Placements",
    subtitle: "Computer Science fees & packages",
    prompt: "Computer Science B.Tech fees and placement packages",
    icon: GraduationCap,
    tone: "text-indigo-600 bg-indigo-50 border-indigo-200/80",
  },
  {
    id: "mba",
    title: "MBA & Management",
    subtitle: "Top PGDM / MBA packages",
    prompt: "MBA and Management colleges with highest packages",
    icon: BriefcaseBusiness,
    tone: "text-violet-700 bg-violet-50 border-violet-200/80",
  },
  {
    id: "medical",
    title: "Medical & MBBS",
    subtitle: "MBBS colleges & fee details",
    prompt: "MBBS and medical colleges with total course fees",
    icon: Stethoscope,
    tone: "text-emerald-700 bg-emerald-50 border-emerald-200/80",
  },
] as const;

export function AiCounselorDrawer({
  open,
  onClose,
  exams = [],
  variant = "popup",
}: AiCounselorDrawerProps) {
  useScrollLock(variant === "drawer" && open);
  const comparison = useCollegeComparison();
  const hasCompareBar = (comparison?.selected.length ?? 0) > 0;

  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  // Guest quota tracking (6 free chats before sign-in required)
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [guestRemaining, setGuestRemaining] = useState<number>(GUEST_FREE_CHAT_LIMIT);
  const [authRequired, setAuthRequired] = useState(false);

  // Student Profile Context
  const [exam, setExam] = useState(exams[0]?.slug || "");
  const [rank, setRank] = useState("");
  const [category, setCategory] = useState("GEN");
  const [homeState, setHomeState] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/v1/ai/counselor", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setSignedIn(Boolean(data.signedIn));
        if (!data.signedIn && typeof data.guestRemaining === "number") {
          setGuestRemaining(data.guestRemaining);
          setAuthRequired(data.guestRemaining <= 0);
        } else if (data.signedIn) {
          setAuthRequired(false);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open, authRequired]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const handleSend = async (customQuery?: string) => {
    const textToSend = customQuery || input;
    if (!textToSend.trim() || loading || authRequired) return;

    const newMessages: Message[] = [...messages, { role: "user", content: textToSend }];
    setMessages(newMessages);
    if (!customQuery) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/v1/ai/counselor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: textToSend,
          profile: {
            entranceExam: exam,
            rankOrPercentile: Number(rank) || undefined,
            category,
            homeState,
          },
        }),
      });

      const json = await res.json().catch(() => null);

      if (res.status === 401 && json?.requiresAuth) {
        setSignedIn(false);
        setGuestRemaining(0);
        setAuthRequired(true);
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content:
              "You've used all 6 free AI counselor chats. Sign in or create a free account below to keep chatting!",
          },
        ]);
        return;
      }

      if (res.ok && json) {
        setMessages([...newMessages, { role: "assistant", content: json.answer }]);
        if (typeof json.signedIn === "boolean") setSignedIn(json.signedIn);
        if (json.signedIn === false && typeof json.guestRemaining === "number") {
          setGuestRemaining(json.guestRemaining);
        }
      } else {
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content:
              "I encountered a network difficulty retrieving college data. Please retry or adjust your query.",
          },
        ]);
      }
    } catch (err) {
      console.error(err);
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content:
            "Counselor service is momentarily unavailable. Please check your connectivity.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  const isPopup = variant === "popup";
  const popupBottomClass = hasCompareBar
    ? "bottom-[13.5rem] md:bottom-44"
    : "bottom-[8.75rem] md:bottom-24";

  const chatCard = (
    <div
      role="dialog"
      aria-label="AI Admissions Counselor"
      className={
        isPopup
          ? `fixed ${popupBottomClass} right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[410px] h-[min(590px,calc(100vh-9.5rem))] bg-white dark:bg-slate-950 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_64px_-12px_rgba(15,23,42,0.38)] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-200`
          : "w-full max-w-full sm:max-w-lg bg-background h-full shadow-2xl flex flex-col border-l animate-in slide-in-from-right duration-200"
      }
    >
      {/* Popup / Drawer Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#0f1f4a] via-[#1d4ed8] to-[#6d28d9] text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0 shadow-xs">
            <AiCounselorIcon className="w-5 h-5" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#1d4ed8]" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-white flex items-center gap-1.5 truncate">
              <span>AI Counselor</span>
              {signedIn === false ? (
                <span className="text-[10px] bg-white/15 border border-white/20 text-amber-200 font-bold px-1.5 py-0.5 rounded-full">
                  {guestRemaining} free left
                </span>
              ) : (
                <span className="text-[10px] bg-white/15 border border-white/20 text-amber-200 font-bold px-1.5 py-0.5 rounded-full">
                  AI LIVE
                </span>
              )}
            </h3>
            <p className="text-[11px] text-white/85 truncate">
              Colleges, Cutoffs, Fees &amp; Rankings
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {messages.length > 1 && (
            <button
              type="button"
              onClick={() => setMessages([INITIAL_MESSAGE])}
              title="Reset chat & show all suggestions"
              aria-label="Reset chat"
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowProfile((prev) => !prev)}
            title="Exam & Rank profile filters"
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
              showProfile
                ? "bg-white text-[#1a3068]"
                : "bg-white/15 hover:bg-white/25 text-white"
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            <span>Profile</span>
          </button>
          <button
            type="button"
            aria-label="Close counselor"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            {isPopup ? <ChevronDown className="w-5 h-5" /> : <X className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Student Profile Filter Bar */}
      {showProfile && (
        <div className="p-3 border-b bg-slate-50 dark:bg-slate-900/60 text-xs flex flex-wrap gap-2 items-center animate-in fade-in slide-in-from-top-1 duration-150 shrink-0">
          <span className="font-semibold text-muted-foreground">Profile:</span>
          {exams.length > 0 && (
            <select
              value={exam}
              onChange={(e) => setExam(e.target.value)}
              className="border rounded-lg px-2 py-1 bg-background text-xs"
            >
              <option value="">Any Exam</option>
              {exams.map((ex) => (
                <option key={ex.slug} value={ex.slug}>
                  {ex.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="number"
            placeholder="Rank / Score"
            value={rank}
            onChange={(e) => setRank(e.target.value)}
            className="border rounded-lg px-2 py-1 w-24 bg-background text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="border rounded-lg px-2 py-1 bg-background text-xs"
          >
            <option value="GEN">General</option>
            <option value="OBC">OBC-NCL</option>
            <option value="SC">SC</option>
            <option value="ST">ST</option>
            <option value="EWS">EWS</option>
          </select>
          <input
            type="text"
            placeholder="Home State"
            value={homeState}
            onChange={(e) => setHomeState(e.target.value)}
            className="border rounded-lg px-2 py-1 w-24 bg-background text-xs"
          />
        </div>
      )}

      {/* Chat Stream History */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3.5 bg-slate-50/50 dark:bg-slate-950">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 text-xs leading-relaxed ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "assistant" && (
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#1a3068] via-[#2563eb] to-[#7c3aed] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <AiCounselorIcon className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line shadow-2xs ${
                m.role === "user"
                  ? "rounded-tr-xs bg-gradient-to-tr from-[#1a3068] to-[#2563eb] text-white font-medium"
                  : "rounded-tl-xs bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-foreground"
              }`}
            >
              {m.content}
            </div>
            {m.role === "user" && (
              <div className="w-7 h-7 rounded-full bg-[#1a3068] text-white flex items-center justify-center shrink-0 mt-0.5 font-bold">
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        ))}

        {/* Interactive Topic Suggestion Grid on Fresh Conversation */}
        {messages.length === 1 && !loading && !authRequired && (
          <div className="pt-1 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-0.5">
              Popular Questions to Explore
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {QUICK_SUGGESTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSend(item.prompt)}
                    className="group text-left rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 hover:border-[#2563eb]/50 hover:shadow-md transition-all flex items-start gap-2.5 cursor-pointer"
                  >
                    <span
                      className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${item.tone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-foreground group-hover:text-[#1d4ed8] truncate">
                        {item.title}
                      </span>
                      <span className="block text-[10.5px] text-muted-foreground line-clamp-1">
                        {item.subtitle}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {loading && (
          <div className="flex items-start gap-2.5 text-xs">
            <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#1a3068] via-[#2563eb] to-[#7c3aed] text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 animate-spin" />
            </div>
            <div className="rounded-2xl rounded-tl-xs bg-white dark:bg-slate-900 border border-slate-200/80 px-3.5 py-2.5 text-muted-foreground flex items-center gap-2 shadow-2xs">
              <span className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-bounce" />
              </span>
              <span>Checking colleges &amp; cutoffs...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Auth Gate Banner after 6 Free Guest Chats, OR Quick Suggestions + Input */}
      {authRequired ? (
        <div className="p-4 border-t bg-amber-50/70 dark:bg-slate-900 shrink-0">
          <SignInPrompt message="You've reached the 6 free guest chat limit. Sign in or create a free account to continue chatting!" />
        </div>
      ) : (
        <>
          <div className="px-3 py-2 border-t bg-white dark:bg-slate-950 flex gap-1.5 overflow-x-auto no-scrollbar text-[11px] whitespace-nowrap shrink-0">
            {QUICK_SUGGESTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleSend(item.prompt)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-200 hover:text-[#1d4ed8] transition-colors text-slate-700 font-medium cursor-pointer disabled:opacity-50"
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3 border-t bg-white dark:bg-slate-950 flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Ask about colleges, cutoffs, or fees..."
              className="flex-1 border border-slate-200 rounded-xl px-3.5 py-2 text-xs bg-slate-50 focus:bg-white outline-hidden focus:border-[#1a3068] transition-colors"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={loading || !input.trim()}
              aria-label="Send message"
              className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#0f1f4a] via-[#2563eb] to-[#7c3aed] text-white font-semibold text-xs flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-all shadow-sm cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  );

  if (isPopup) return chatCard;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
      {chatCard}
    </div>
  );
}
