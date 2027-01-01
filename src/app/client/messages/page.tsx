"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "@/components/session";
import { api } from "@/lib/api";
import { NotificationToggle } from "@/components/notification-toggle";
import { FriendAvatar } from "@/components/friend-avatar";
import { GroupChatPanel } from "@/components/group-chat-panel";

type Message = { id: string; sender_role: string; sender_name: string; body: string };
type FriendMessage = { id: string; sender_name: string; body: string; mine: boolean };
type FriendCard = {
  id: string;
  friendship_id: string;
  name: string;
  avatar_media_id: string | null;
  unread?: number;
  relationship?: "none" | "friends" | "incoming" | "outgoing";
};

export default function ClientMessagesPage() {
  return (
    <Suspense fallback={<p>Loading chat…</p>}>
      <ClientChat />
    </Suspense>
  );
}

function ClientChat() {
  const { me } = useSession();
  const router = useRouter();
  const search = useSearchParams();
  const clientId = me?.prefs.active_client_id;
  const friendId = search.get("friend") || "";
  const tab = search.get("tab") === "friends" || friendId ? "friends" : search.get("tab") === "group" ? "group" : "coach";
  const [group, setGroup] = useState<{ id: string; name: string; unread: number } | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [coach, setCoach] = useState("your coach");
  const [text, setText] = useState("");
  const [friends, setFriends] = useState<FriendCard[]>([]);
  const [incoming, setIncoming] = useState<FriendCard[]>([]);
  const [outgoing, setOutgoing] = useState<FriendCard[]>([]);
  const [results, setResults] = useState<FriendCard[]>([]);
  const [query, setQuery] = useState("");
  const [friendName, setFriendName] = useState("");
  const [friendMessages, setFriendMessages] = useState<FriendMessage[]>([]);
  const [friendText, setFriendText] = useState("");
  const [error, setError] = useState("");

  async function loadCoach() {
    if (!clientId) return;
    const data = await api<{ messages: Message[] }>(`/api/messages?clientId=${clientId}`);
    setMessages(data.messages);
    const today = await api<{ client: { coach_name: string } }>(`/api/today?clientId=${clientId}`);
    setCoach(today.client.coach_name);
    await api(`/api/messages/threads/${clientId}/read`, { method: "POST" });
  }

  async function loadFriends() {
    const data = await api<{ friends: FriendCard[]; incoming: FriendCard[]; outgoing: FriendCard[] }>("/api/friends");
    setFriends(data.friends);
    setIncoming(data.incoming);
    setOutgoing(data.outgoing);
    setResults(query.includes("@") ? await api<FriendCard[]>(`/api/friends/search?q=${encodeURIComponent(query)}`) : []);
  }

  async function loadFriendThread(id: string) {
    const data = await api<{ friend: { name: string }; messages: FriendMessage[] }>(`/api/friends/${id}/messages`);
    setFriendName(data.friend.name);
    setFriendMessages(data.messages);
  }

  async function refreshBadge() {
    const unread = await api<{ unread: number }>("/api/messages/unread");
    window.dispatchEvent(new CustomEvent("apf-unread", { detail: unread.unread }));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const groups = await api<{ threads: { id: string; name: string; unread: number }[] }>("/api/group-threads");
        if (!cancelled) setGroup(groups.threads[0] ?? null);
        if (tab === "coach") await loadCoach();
        else if (tab === "group") {
          await refreshBadge();
        } else {
          await loadFriends();
          await api("/api/friends/notices/seen", { method: "POST", body: JSON.stringify({ kind: "incoming" }) });
          if (friendId) {
            await loadFriendThread(friendId);
            await api("/api/friends/notices/seen", { method: "POST", body: JSON.stringify({ kind: "accepted", friend_id: friendId }) });
          }
        }
        if (!cancelled) {
          setError("");
          await refreshBadge();
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load chat");
      }
    }
    void load();
    const timer = setInterval(() => void load(), 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [clientId, tab, friendId, query]);

  async function sendCoach(event: React.FormEvent) {
    event.preventDefault();
    if (!clientId || !text.trim()) return;
    await api("/api/messages", {
      method: "POST",
      body: JSON.stringify({ client_id: clientId, body: text, sender_role: "client" }),
    });
    setText("");
    await loadCoach();
  }

  async function sendFriend(event: React.FormEvent) {
    event.preventDefault();
    if (!friendId || !friendText.trim()) return;
    await api(`/api/friends/${friendId}/messages`, {
      method: "POST",
      body: JSON.stringify({ body: friendText }),
    });
    setFriendText("");
    await loadFriendThread(friendId);
  }

  async function act(path: string, method = "POST") {
    setError("");
    try {
      await api(path, { method });
      await loadFriends();
      await refreshBadge();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that friend request");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button className={`btn ${tab === "coach" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => router.push("/client/messages")}>
          Coach
        </button>
        <button className={`btn ${tab === "friends" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => router.push("/client/messages?tab=friends")}>
          Friends{incoming.length ? ` · ${incoming.length}` : ""}
        </button>
        {group ? (
          <button className={`btn ${tab === "group" ? "btn-primary" : "btn-ghost"}`} type="button" onClick={() => router.push("/client/messages?tab=group")}>
            Group{group.unread ? ` · ${group.unread}` : ""}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-sm font-bold text-[#9b2c2c]">{error}</p> : null}

      {tab === "group" && group ? (
        <GroupChatPanel threadId={group.id} title={group.name} />
      ) : tab === "coach" ? (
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
          <form className="mt-4 flex gap-2" onSubmit={(event) => void sendCoach(event)}>
            <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="Message your coach" />
            <button className="btn btn-primary" type="submit">Send</button>
          </form>
        </div>
      ) : friendId ? (
        <div className="card flex min-h-[70dvh] flex-col p-4">
          <button className="btn btn-ghost self-start" type="button" onClick={() => router.push("/client/messages?tab=friends")}>
            ← Friends
          </button>
          <h1 className="display mt-3 text-3xl">{friendName || "Friend"}</h1>
          <p className="text-sm text-muted">Friend chat</p>
          <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
            {friendMessages.map((message) => (
              <div key={message.id} className={`max-w-[85%] rounded-2xl px-3 py-2 ${message.mine ? "ml-auto bg-charcoal text-white" : "bg-cream"}`}>
                <p className="text-xs opacity-70">{message.sender_name}</p>
                <p>{message.body}</p>
              </div>
            ))}
          </div>
          <form className="mt-4 flex gap-2" onSubmit={(event) => void sendFriend(event)}>
            <input className="field" value={friendText} onChange={(e) => setFriendText(e.target.value)} placeholder="Message your friend" />
            <button className="btn btn-primary" type="submit">Send</button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <section className="card space-y-3 p-4">
            <h1 className="display text-3xl">Friends</h1>
            <p className="text-sm text-muted">Enter the exact email of the member you want to add. A name search is not available.</p>
            <input className="field" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Exact email" aria-label="Exact email" />
            <div className="space-y-2">
              {results.map((person) => (
                <div key={person.id} className="flex items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2">
                  <div className="flex items-center gap-3">
                    <FriendAvatar name={person.name} avatarId={person.avatar_media_id} />
                    <p className="font-bold">{person.name}</p>
                  </div>
                  {person.relationship === "none" || !person.relationship ? (
                    <button
                      className="btn btn-blush"
                      type="button"
                      onClick={() => {
                        setError("");
                        void api("/api/friends/requests", { method: "POST", body: JSON.stringify({ client_id: person.id }) })
                          .then(() => loadFriends())
                          .then(() => refreshBadge())
                          .catch((err: Error) => setError(err.message));
                      }}
                    >
                      Add friend
                    </button>
                  ) : (
                    <span className="text-sm font-bold text-muted">
                      {person.relationship === "friends" ? "Friends" : person.relationship === "outgoing" ? "Requested" : "Respond below"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          <FriendSection title="Friend requests" empty="No incoming friend requests.">
            {incoming.map((person) => (
              <FriendRow key={person.friendship_id} person={person}>
                <button className="btn btn-primary" type="button" onClick={() => void act(`/api/friends/requests/${person.friendship_id}/accept`)}>Accept</button>
                <button className="btn btn-ghost" type="button" onClick={() => void act(`/api/friends/requests/${person.friendship_id}/decline`)}>Decline</button>
              </FriendRow>
            ))}
          </FriendSection>

          <FriendSection title="Sent requests" empty="No pending sent requests.">
            {outgoing.map((person) => (
              <FriendRow key={person.friendship_id} person={person}>
                <button className="btn btn-ghost" type="button" onClick={() => void act(`/api/friends/requests/${person.friendship_id}`, "DELETE")}>Cancel</button>
              </FriendRow>
            ))}
          </FriendSection>

          <FriendSection title="Your friends" empty="No friends yet.">
            {friends.map((person) => (
              <FriendRow key={person.id} person={person}>
                <button className="btn btn-primary" type="button" onClick={() => router.push(`/client/messages?friend=${person.id}`)}>
                  Chat{person.unread ? ` · ${person.unread}` : ""}
                </button>
                <button className="btn btn-ghost" type="button" onClick={() => void act(`/api/friends/${person.id}`, "DELETE")}>Remove</button>
              </FriendRow>
            ))}
          </FriendSection>
        </div>
      )}
    </div>
  );
}

function FriendSection({ title, empty, children }: { title: string; empty: string; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : children;
  const hasItems = Array.isArray(items) ? items.length > 0 : Boolean(items);
  return (
    <section className="card space-y-3 p-4">
      <h2 className="display text-2xl">{title}</h2>
      {hasItems ? children : <p className="text-sm text-muted">{empty}</p>}
    </section>
  );
}

function FriendRow({ person, children }: { person: FriendCard; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream px-3 py-2">
      <div className="flex items-center gap-3">
        <FriendAvatar name={person.name} avatarId={person.avatar_media_id} />
        <p className="font-bold">{person.name}</p>
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}
