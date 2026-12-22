"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { NotificationToggle } from "@/components/notification-toggle";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type Thread = { id: string; name: string; coach_name: string; last_body: string | null; unread: number };
type Message = { id: string; sender_role: string; sender_name: string; body: string; created_at: string };

export default function CoachMessagesPage() {
  const search = useSearchParams();
  const router = useRouter();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [active, setActive] = useState(search.get("client") || "");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");

  async function loadThreads() {
    const data = await api<{ threads: Thread[] }>("/api/messages");
    setThreads(data.threads);
    setActive((current) => current || data.threads[0]?.id || "");
  }

  async function loadThread(clientId: string) {
    if (!clientId) return;
    const data = await api<{ messages: Message[] }>(`/api/messages?clientId=${clientId}`);
    setMessages(data.messages);
    await api(`/api/messages/threads/${clientId}/read`, { method: "POST" });
    const unread = await api<{ unread: number }>("/api/messages/unread");
    window.dispatchEvent(new CustomEvent("apf-unread", { detail: unread.unread }));
    await loadThreads();
  }

  useEffect(() => {
    void loadThreads();
  }, []);

  useEffect(() => {
    void loadThread(active);
    const timer = setInterval(() => void loadThread(active), 4000);
    return () => clearInterval(timer);
  }, [active]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/messages", {
      method: "POST",
      body: JSON.stringify({ client_id: active, body: text, sender_role: "coach" }),
    });
    setText("");
    await loadThread(active);
    await loadThreads();
  }

  return (
    <div className="grid gap-4 md:grid-cols-[240px_1fr]">
      <div className="card divide-y divide-line overflow-hidden">
        {threads.map((thread) => (
          <button
            key={thread.id}
            className={`block w-full p-4 text-left ${active === thread.id ? "bg-cream" : "bg-white"}`}
            onClick={() => {
              setActive(thread.id);
              router.replace(`/coach/messages?client=${thread.id}`);
            }}
          >
            <p className="font-bold">
              {thread.name}
              {Number(thread.unread) > 0 ? ` · ${thread.unread}` : ""}
            </p>
            <p className="truncate text-sm text-muted">{thread.last_body ?? "No messages yet"}</p>
          </button>
        ))}
      </div>
      <div className="card flex min-h-[60dvh] flex-col p-4">
        <div className="mb-3 flex justify-end">
          <NotificationToggle />
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto">
          {messages.map((message) => (
            <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${message.sender_role === "coach" ? "ml-auto bg-charcoal text-white" : "bg-cream"}`}>
              <p className="text-xs opacity-70">{message.sender_name}</p>
              <p>{message.body}</p>
            </div>
          ))}
        </div>
        <form className="mt-4 flex gap-2" onSubmit={(event) => void send(event)}>
          <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a coaching note" />
          <button className="btn btn-primary" type="submit">Send</button>
        </form>
      </div>
    </div>
  );
}
