"use client";

import { useActionState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { sendMessage, type FormState } from "@/app/actions";
import { useI18n } from "@/i18n/client";

export type ChatMessage = { id: number; mine: boolean; body: string; time: string };

export function Chat({ conversationId, messages }: { conversationId: number; messages: ChatMessage[] }) {
  const { t } = useI18n();
  const router = useRouter();
  const [state, action, pending] = useActionState<FormState, FormData>(sendMessage, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // poll for new messages every 5 s
  useEffect(() => {
    const id = setInterval(() => router.refresh(), 5000);
    return () => clearInterval(id);
  }, [router]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  return (
    <div className="flex flex-col">
      <div className="space-y-2 px-1 py-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug shadow-sm sm:max-w-[70%] ${
                m.mine ? "rounded-br-md bg-want-600 text-white" : "rounded-bl-md border border-slate-200 bg-surface text-slate-900"
              }`}
            >
              <p className="whitespace-pre-line">{m.body}</p>
              <p className={`mt-0.5 text-right text-[11px] ${m.mine ? "text-white/70" : "text-slate-400"}`}>{m.time}</p>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        ref={formRef}
        action={action}
        className="sticky bottom-[4.5rem] flex gap-2 border-t border-slate-200 bg-canvas py-3 md:bottom-0"
      >
        <input type="hidden" name="conversation_id" value={conversationId} />
        <input name="body" required autoComplete="off" placeholder={t.messages.placeholder} className="input flex-1 rounded-full! px-4" aria-label={t.messages.placeholder} />
        <button disabled={pending} className="btn-primary rounded-full! px-4" aria-label={t.messages.send}>
          <SendHorizontal className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
