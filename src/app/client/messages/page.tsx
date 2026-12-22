"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { NotificationToggle } from "@/components/notification-toggle";

type Message = { id: string; sender_role: string; sender_name: string; body: string };

export default function ClientMessagesPage() {
  const { me } = useSession();
  const clientId = me?.prefs.active_client_id;
  const [messages, setMessages] = useState<Message[]>([]);
  const [coach, setCoach] = useState("your coach");
  const [text, setText] = useState("");

  async function load() {
    if (!clientId) return;
    const data = await api<{ client: { coach_id: string }; messages: Message[] }>(`/api/messages?clientId=${clientId}`);
    setMessages(data.messages);
    const today = await api<{ client: { coach_name: string } }>(`/api/today?clientId=${clientId}`);
    setCoach(today.client.coach_name);
    await api(`/api/messages/threads/${clientId}/read`, { method: "POST" });
    window.dispatchEvent(new CustomEvent("apf-unread", { detail: 0 }));
  }

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => clearInterval(timer);
  }, [clientId]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId) return;
    await api("/api/messages", {
      method: "POST",
      body: JSON.stringify({ client_id: clientId, body: text, sender_role: "client" }),
    });
    setText("");
    await load();
  }

  return (
    <div className="card flex min-h-[70dvh] flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="display text-3xl">Messages</h1>
          <p className="text-sm text-muted">Chat with {coach}</p>
        </div>
        <NotificationToggle />
      </div>
      <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${message.sender_role === "client" ? "ml-auto bg-charcoal text-white" : "bg-cream"}`}>
            <p className="text-xs opacity-70">{message.sender_name}</p>
            <p>{message.body}</p>
          </div>
        ))}
      </div>
      <form className="mt-4 flex gap-2" onSubmit={(event) => void send(event)}>
        <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message your coach" />
        <button className="btn btn-primary" type="submit">Send</button>
      </form>
    </div>
  );
}
