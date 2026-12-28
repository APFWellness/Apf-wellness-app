"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

type GroupMessage = {
  id: string;
  sender_name: string;
  sender_role: string;
  body: string;
  mine?: boolean;
};

export function GroupChatPanel({ threadId, title }: { threadId: string; title: string }) {
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ messages: GroupMessage[] }>(`/api/group-threads/${threadId}/messages`);
    setMessages(data.messages);
    const unread = await api<{ unread: number }>("/api/messages/unread");
    window.dispatchEvent(new CustomEvent("apf-unread", { detail: unread.unread }));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
    const timer = setInterval(() => void load().catch(() => undefined), 4000);
    return () => clearInterval(timer);
  }, [threadId]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setError("");
    try {
      await api(`/api/group-threads/${threadId}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text }),
      });
      setText("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that message");
    }
  }

  return (
    <div className="card flex min-h-[70dvh] flex-col p-4">
      <h1 className="display text-3xl">{title}</h1>
      <p className="text-sm text-muted">Trainer group chat</p>
      {error ? <p className="mt-2 text-sm font-bold text-[#9b2c2c]">{error}</p> : null}
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${message.mine ? "ml-auto bg-charcoal text-white" : "bg-cream"}`}>
            <p className="text-xs opacity-70">
              {message.sender_name} · {message.sender_role}
            </p>
            <p>{message.body}</p>
          </div>
        ))}
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(event) => void send(event)}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message the group" />
        <button className="btn btn-primary" type="submit">Send</button>
      </form>
    </div>
  );
}
