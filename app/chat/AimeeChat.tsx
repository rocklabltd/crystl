"use client";

import { useEffect, useRef, useState, useTransition } from "react";

type ChatMessage = {
  content: string;
  role: "assistant" | "user";
};

type EnquiryDraft = {
  brand_or_company_name: string;
  country: string;
  email: string;
  extra_notes: string;
  full_name: string;
  launch_timeline: string;
  needs_formulation_help: string;
  needs_packaging_label_help: string;
  phone: string;
  product_type: string;
  target_market: string;
  target_quantity: string;
};

function renderMessageContent(content: string) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line, index, array) => line.length > 0 || (index > 0 && array[index - 1]?.length > 0));

  const elements: React.ReactNode[] = [];
  let bulletItems: string[] = [];

  function flushBullets() {
    if (!bulletItems.length) {
      return;
    }

    elements.push(
      <ul key={`bullets-${elements.length}`} className="my-2 list-disc space-y-1 pl-5">
        {bulletItems.map((item, index) => (
          <li key={`${item}-${index}`}>{item}</li>
        ))}
      </ul>
    );

    bulletItems = [];
  }

  for (const line of lines) {
    const bulletMatch = line.match(/^[-*]\s+(.+)$/) || line.match(/^\d+\.\s+(.+)$/);

    if (bulletMatch) {
      bulletItems.push(bulletMatch[1]);
      continue;
    }

    flushBullets();
    elements.push(
      <p key={`paragraph-${elements.length}`} className="mb-2 last:mb-0">
        {line}
      </p>
    );
  }

  flushBullets();

  return elements;
}

const emptyDraft: EnquiryDraft = {
  brand_or_company_name: "",
  country: "",
  email: "",
  extra_notes: "",
  full_name: "",
  launch_timeline: "",
  needs_formulation_help: "",
  needs_packaging_label_help: "",
  phone: "",
  product_type: "",
  target_market: "",
  target_quantity: "",
};

const STORAGE_KEY = "supplement-lab-aimee-chat";

function createSessionKey() {
  return crypto.randomUUID();
}

export function AimeeChat(props: {
  assistantName: string;
  brandName: string;
  logoSrc: string;
  primaryColour: string;
  publicEmail: string;
  publicPhone: string | null;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: `${props.assistantName} here. What kind of supplement product are you looking to create?`,
    },
  ]);
  const [draft, setDraft] = useState<EnquiryDraft>(emptyDraft);
  const [input, setInput] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [refCode, setRefCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionKey, setSessionKey] = useState<string>(createSessionKey);
  const [isPending, startTransition] = useTransition();
  const [isReady, setIsReady] = useState(false);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      const storedValue = window.localStorage.getItem(STORAGE_KEY);

      if (storedValue) {
        const parsed = JSON.parse(storedValue) as {
          draft?: EnquiryDraft;
          messages?: ChatMessage[];
          refCode?: string | null;
          sessionKey?: string;
          submitted?: boolean;
        };

        if (Array.isArray(parsed.messages) && parsed.messages.length > 0) {
          setMessages(parsed.messages);
        }

        if (parsed.draft) {
          setDraft(parsed.draft);
        }

        if (typeof parsed.submitted === "boolean") {
          setSubmitted(parsed.submitted);
        }

        if (typeof parsed.refCode === "string") {
          setRefCode(parsed.refCode);
        }

        if (typeof parsed.sessionKey === "string" && parsed.sessionKey.trim()) {
          setSessionKey(parsed.sessionKey);
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        draft,
        messages,
        refCode,
        sessionKey,
        submitted,
      })
    );
  }, [draft, isReady, messages, refCode, sessionKey, submitted]);

  useEffect(() => {
    if (!transcriptRef.current) {
      return;
    }

    transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
  }, [isPending, messages]);

  useEffect(() => {
    if (!textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 220)}px`;
  }, [input]);

  useEffect(() => {
    if (!textareaRef.current || submitted) {
      return;
    }

    textareaRef.current.focus();
  }, [isPending, messages, submitted]);

  function resetChat() {
    setMessages([
      {
        role: "assistant",
        content: `${props.assistantName} here. What kind of supplement product are you looking to create?`,
      },
    ]);
    setDraft(emptyDraft);
    setInput("");
    setSubmitted(false);
    setRefCode(null);
    setError(null);
    setSessionKey(createSessionKey());
    window.localStorage.removeItem(STORAGE_KEY);
  }

  function sendMessage(message: string) {
    const trimmed = message.trim();

    if (!trimmed || isPending || submitted) {
      return;
    }

    const nextMessages = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setError(null);

    startTransition(async () => {
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            draft,
            messages: nextMessages,
            sessionKey,
            submitted,
          }),
        });

        const payload = (await response.json()) as {
          assistantMessage?: string;
          draft?: EnquiryDraft;
          error?: string;
          refCode?: string;
          submitted?: boolean;
        };

        if (!response.ok || !payload.assistantMessage) {
          throw new Error(payload.error || "We could not process the chat just now.");
        }

        if (payload.draft) {
          setDraft(payload.draft);
        }

        if (payload.refCode) {
          setRefCode(payload.refCode);
        }

        if (payload.submitted) {
          setSubmitted(true);
        }

        setMessages((current) => [
          ...current,
          { role: "assistant", content: payload.assistantMessage as string },
        ]);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "We could not process the chat just now."
        );
      }
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(input);
  }

  function handleComposerKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  }

  function handleEmailFallback(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();

    const href = `mailto:${props.publicEmail}`;

    void fetch("/api/chat/handoff", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        draft,
        messages,
        refCode,
        sessionKey,
      }),
      keepalive: true,
    }).finally(() => {
      window.location.href = href;
    });
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col px-0 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:h-[calc(100dvh-3rem)] lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:pb-0">
      <aside className="hidden h-full flex-col border-r border-white/10 bg-[#2f3940] px-4 py-5 lg:flex">
        <div className="rounded-[24px] border border-white/14 bg-white/6 p-4">
          <p className="text-sm leading-7 text-white/78">
            Not enjoying the chat with {props.assistantName}? No problem email us here.
          </p>
          <div className="mt-4">
            <a
              href={`mailto:${props.publicEmail}`}
              onClick={handleEmailFallback}
              className="flex rounded-[18px] border border-white/12 px-4 py-3 text-sm text-white/88 transition hover:bg-white/8"
            >
              {props.publicEmail}
            </a>
          </div>
        </div>

        <div className="mt-4 rounded-[24px] border border-white/14 bg-white/6 p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/55">
            How {props.assistantName} works
          </p>
          <p className="mt-3 text-sm leading-7 text-white/72">
            Share your idea in plain English. {props.assistantName} will ask the next best
            questions, build the enquiry quietly in the background, and confirm your ref number
            when it is submitted.
          </p>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 w-full flex-col overflow-hidden lg:px-8">
        <div className="mx-auto flex min-h-0 min-w-0 w-full max-w-5xl flex-col gap-3">
          <div className="grid min-h-[calc(100dvh-8.5rem)] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-[24px] border border-white/14 bg-white/6 sm:rounded-[28px] lg:min-h-0 lg:flex-1 lg:max-h-[calc(100dvh-3rem)] lg:border-white/10 lg:bg-white/[0.04]">
            <div className="flex min-w-0 items-center justify-between border-b border-white/10 px-3 py-2.5 sm:px-5 sm:py-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-white sm:text-lg">Chat to {props.assistantName}</h2>
              </div>
              <div className="ml-3 flex min-w-0 items-center gap-2">
                {refCode ? (
                  <span className="rounded-full border border-[#88c5b1]/30 bg-[#88c5b1]/12 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#d6fff0] sm:px-3 sm:text-xs">
                    Ref {refCode}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={resetChat}
                  className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 text-sm text-white/82 transition hover:bg-white/8"
                >
                  New chat
                </button>
              </div>
            </div>

            <div ref={transcriptRef} className="min-h-0 min-w-0 overflow-x-hidden overflow-y-auto">
              <div className="space-y-4 px-3 py-3 sm:space-y-5 sm:px-5 sm:py-5 lg:pt-5">
                {messages.map((message, index) => (
                  <div
                    key={`${message.role}-${index}`}
                    className={`flex min-w-0 ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
                  >
                    <div className="min-w-0 max-w-[96%] sm:max-w-[92%]">
                      <div
                        className={`mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] sm:mb-2 sm:text-xs ${
                          message.role === "assistant" ? "text-white/45" : "text-white/35 text-right"
                        }`}
                      >
                        {message.role === "assistant" ? props.assistantName : "You"}
                      </div>
                      <div
                        className={`break-words rounded-[22px] px-3.5 py-3 text-[15px] leading-7 sm:rounded-[24px] sm:px-4 ${
                          message.role === "assistant"
                            ? "bg-white/8 text-white"
                            : "bg-white text-[#2f3940]"
                        }`}
                      >
                        {renderMessageContent(message.content)}
                      </div>
                    </div>
                  </div>
                ))}

                {isPending ? (
                  <div className="flex min-w-0 justify-start">
                    <div className="min-w-0 max-w-[96%] sm:max-w-[92%]">
                      <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white/45 sm:mb-2 sm:text-xs">
                        {props.assistantName}
                      </div>
                      <div className="break-words rounded-[22px] bg-white/8 px-3.5 py-3 text-[15px] leading-7 text-white sm:rounded-[24px] sm:px-4">
                        <span className="inline-flex items-center gap-1.5 text-white/80">
                          <span className="h-2 w-2 rounded-full bg-white/50" />
                          <span className="h-2 w-2 rounded-full bg-white/50" />
                          <span className="h-2 w-2 rounded-full bg-white/50" />
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {submitted ? (
                  <div className="rounded-[24px] border border-[#88c5b1]/30 bg-[#88c5b1]/10 px-4 py-4 text-sm leading-7 text-white/88">
                    Your enquiry has been submitted. We will review it and come back to you shortly.
                  </div>
                ) : null}

                {error ? (
                  <div className="rounded-[20px] border border-[#f1b1a8]/30 bg-[#f1b1a8]/12 px-4 py-3 text-sm text-white">
                    {error}
                  </div>
                ) : null}
              </div>
            </div>

            {!submitted ? (
              <div className="border-t border-white/10 px-3 py-3 sm:px-5 sm:py-4 lg:px-6 lg:py-4">
                <form onSubmit={handleSubmit}>
                  <label htmlFor="aimee-message" className="sr-only">
                    Message
                  </label>
                  <div className="rounded-[22px] border border-white/12 bg-[#364149] p-2 shadow-[0_18px_60px_rgba(0,0,0,0.18)] sm:rounded-[28px] sm:p-2.5 lg:rounded-[30px]">
                    <div className="flex min-w-0 items-end gap-3">
                      <textarea
                        ref={textareaRef}
                        id="aimee-message"
                        value={input}
                        onChange={(event) => setInput(event.target.value)}
                        onKeyDown={handleComposerKeyDown}
                        placeholder="Message Aimee..."
                        rows={1}
                        disabled={isPending}
                        className="min-h-0 min-w-0 flex-1 resize-none bg-transparent px-2 py-1.5 text-[15px] leading-6 text-white outline-none placeholder:text-white/40"
                      />
                      <button
                        type="submit"
                        disabled={isPending || !input.trim() || !isReady}
                        className="shrink-0 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#2f3940] transition hover:bg-white/92 disabled:cursor-not-allowed disabled:opacity-55 sm:px-5"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            ) : null}
          </div>

          <div className="rounded-[24px] border border-white/14 bg-white/6 p-4 lg:hidden">
            <p className="text-sm leading-6 text-white/78">
              Not enjoying the chat with {props.assistantName}? No problem email us here.
            </p>
            <div className="mt-3">
              <a
                href={`mailto:${props.publicEmail}`}
                onClick={handleEmailFallback}
                className="flex rounded-[18px] border border-white/12 px-4 py-3 text-sm text-white/88 transition hover:bg-white/8"
              >
                {props.publicEmail}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
