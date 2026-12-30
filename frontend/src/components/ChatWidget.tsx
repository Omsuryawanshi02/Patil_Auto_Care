"use client";

import { useState } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface Msg {
  sender: "user" | "bot";
  text: string;
}

export function ChatWidget({ publicToken }: { publicToken?: string }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      sender: "bot",
      text: "Hi! Ask me about workshop hours, online booking, loyalty points, or your bike status.",
    },
  ]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setMessages((prev) => [...prev, { sender: "user", text }]);
    setInput("");
    setBusy(true);
    try {
      const res = await apiFetch<{ reply: string }>(
        "/api/chat",
        {
          method: "POST",
          body: JSON.stringify({ message: text, public_token: publicToken || null }),
        },
        false
      );
      setMessages((prev) => [...prev, { sender: "bot", text: res.reply }]);
    } catch {
      setMessages((prev) => [...prev, { sender: "bot", text: "Sorry, assistant is temporarily unavailable." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 print:hidden">
      {open ? (
        <div className="w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[440px]">
          <div className="bg-neutral-950 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-orange-400" />
              <span className="font-bold text-sm">Patil Auto Care Assistant</span>
            </div>
            <button onClick={() => setOpen(false)} className="text-neutral-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 p-3 space-y-2.5 overflow-y-auto bg-neutral-50 text-xs">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] px-3 py-2 rounded-xl ${
                    m.sender === "user"
                      ? "bg-[#ff682c] text-black font-medium"
                      : "bg-white border border-neutral-200 text-neutral-800"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={send} className="p-2.5 border-t border-neutral-200 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question..."
              className="flex-1 px-3 py-2 border border-neutral-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-3 py-2 bg-neutral-950 text-white rounded-xl hover:bg-neutral-800 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-3 sm:px-4 py-3 bg-neutral-950 hover:bg-neutral-800 text-white rounded-full shadow-xl border border-neutral-700 text-xs font-bold transition"
        >
          <MessageSquare className="w-4 h-4 text-orange-400" />
          <span className="sr-only sm:not-sr-only">Ask AI Assistant</span>
        </button>
      )}
    </div>
  );
}
