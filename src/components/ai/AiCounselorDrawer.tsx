"use client";

import { ActionAuthGate, redirectIfUnauthorized } from "@/components/auth/SignInPrompt";
import { useEffect, useRef, useState } from "react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useCollegeComparison } from "@/components/public/CollegeComparison";
import {
  Sparkles,
  X,
  Send,
  Bot,
  User,
  SlidersHorizontal,
  ChevronDown,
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

export function AiCounselorDrawer({
  open,
  onClose,
  exams = [],
  variant = "popup",
}: AiCounselorDrawerProps) {
  useScrollLock(variant === "drawer" && open);
  const comparison = useCollegeComparison();
  const hasCompareBar = (comparison?.selected.length ?? 0) > 0;

  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! Ask me about colleges by name, city, state, courses, fees, placements, or cutoffs.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  // Student Profile Context
  const [exam, setExam] = useState(exams[0]?.slug || "");
  const [rank, setRank] = useState("");
  const [category, setCategory] = useState("GEN");
  const [homeState, setHomeState] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, open]);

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
    if (!textToSend.trim() || loading) return;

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

      if (redirectIfUnauthorized(res)) return;
      if (res.ok) {
        const json = await res.json();
        setMessages([...newMessages, { role: "assistant", content: json.answer }]);
      } else {
        setMessages([
          ...newMessages,
          {
            role: "assistant",
            content:
              "I encountered a network difficulty retrieving official JoSAA data. Please retry or adjust your score filters.",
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
          ? `fixed ${popupBottomClass} right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[400px] h-[min(560px,calc(100vh-10rem))] bg-white dark:bg-slate-950 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-[0_24px_64px_-12px_rgba(15,23,42,0.38)] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 slide-in-from-bottom-4 duration-200`
          : "w-full max-w-full sm:max-w-lg bg-background h-full shadow-2xl flex flex-col border-l animate-in slide-in-from-right duration-200"
      }
    >
      {/* Popup / Drawer Header */}
      <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-[#0f1f4a] via-[#1a3068] to-[#3730a3] text-white shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Bot className="w-5 h-5" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#1a3068]" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-sm text-white flex items-center gap-1.5 truncate">
              <span>AI Counselor</span>
              <span className="text-[10px] bg-white/15 border border-white/20 text-amber-200 font-bold px-1.5 py-0.5 rounded-full">
                AI LIVE
              </span>
            </h3>
            <p className="text-[11px] text-white/80 truncate">
              Colleges, Cutoffs, Fees &amp; Rankings
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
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

      <ActionAuthGate message="Sign in to ask the admissions counselor a question.">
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
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-3 bg-slate-50/50 dark:bg-slate-950">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-2.5 text-xs leading-relaxed ${
                m.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {m.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#1a3068] to-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 whitespace-pre-line shadow-2xs ${
                  m.role === "user"
                    ? "rounded-tr-xs bg-gradient-to-tr from-[#1a3068] to-[#274699] text-white font-medium"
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

          {loading && (
            <div className="flex items-start gap-2.5 text-xs">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#1a3068] to-indigo-600 text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
              </div>
              <div className="rounded-2xl rounded-tl-xs bg-white dark:bg-slate-900 border border-slate-200/80 px-3.5 py-2.5 text-muted-foreground flex items-center gap-2 shadow-2xs">
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                </span>
                <span>Checking colleges &amp; cutoffs...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Queries */}
        <div className="px-3 py-2 border-t bg-white dark:bg-slate-950 flex gap-1.5 overflow-x-auto no-scrollbar text-[11px] whitespace-nowrap shrink-0">
          {[
            "Show published colleges matching my profile",
            "List courses and fee structures",
            "Show recorded placement statistics",
          ].map((prompt, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSend(prompt)}
              className="px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-[#1a3068] transition-colors text-slate-600 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Form */}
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
            className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#1a3068] via-indigo-600 to-[#c41e1e] text-white font-semibold text-xs flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition-all shadow-sm cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </ActionAuthGate>
    </div>
  );

  if (isPopup) return chatCard;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end">
      {chatCard}
    </div>
  );
}
