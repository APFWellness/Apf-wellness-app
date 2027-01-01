"use client";

import { useEffect, useMemo, useState } from "react";
import { api, money } from "@/lib/api";

type Program = { id: string; name: string; description: string; days_per_week: number; is_premade: boolean };
type Quote = {
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  tax_label: string;
  promo_applied: boolean;
};

const states = ["WA", "ID", "OR", "CA", "MT", "AZ", "TX", "NY"];

export default function StorePage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selected, setSelected] = useState<Program | null>(null);
  const [plan, setPlan] = useState<"monthly" | "yearly">("monthly");
  const [promo, setPromo] = useState("DEC39");
  const [state, setState] = useState("WA");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [done, setDone] = useState("");

  useEffect(() => {
    void api<Program[]>("/api/programs?kind=master").then((rows) => setPrograms(rows.filter((row) => row.is_premade)));
  }, []);

  useEffect(() => {
    if (!selected) return;
    void api<Quote>("/api/checkout/quote", {
      method: "POST",
      body: JSON.stringify({ plan, promo_code: promo, buyer_state: state }),
    }).then(setQuote);
  }, [selected, plan, promo, state]);

  const premade = useMemo(() => programs, [programs]);

  async function checkout(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const order = await api<{ order_id: string; total_cents: number; status: string }>("/api/checkout/complete", {
      method: "POST",
      body: JSON.stringify({
        program_id: selected.id,
        buyer_name: name,
        buyer_email: email,
        buyer_state: state,
        plan,
        promo_code: promo,
      }),
    });
    setDone(`Order ${order.order_id.slice(0, 8)} saved as pay at studio · ${money(order.total_cents)}`);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Programs store</p>
        <h1 className="display text-4xl">Train with APF</h1>
        <p className="mt-2 text-muted">Premade programs from APF Wellness. Orders stay unpaid until the studio confirms payment.</p>
      </div>
      <div className="grid gap-3">
        {premade.map((program) => (
          <button key={program.id} className="card p-4 text-left" onClick={() => { setSelected(program); setDone(""); }}>
            <h2 className="display text-2xl">{program.name}</h2>
            <p className="mt-1 text-sm text-muted">{program.description}</p>
            <p className="mt-3 font-bold">$49/month · $299 for 1 year</p>
          </button>
        ))}
      </div>
      {selected && (
        <form className="card grid gap-3 p-4" onSubmit={(event) => void checkout(event)}>
          <h2 className="display text-2xl">Checkout · {selected.name}</h2>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={`btn ${plan === "monthly" ? "btn-primary" : "btn-ghost"}`} onClick={() => setPlan("monthly")}>Monthly</button>
            <button type="button" className={`btn ${plan === "yearly" ? "btn-primary" : "btn-ghost"}`} onClick={() => setPlan("yearly")}>1 year</button>
          </div>
          <input className="field" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
          <input className="field" placeholder="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <select className="field" value={state} onChange={(e) => setState(e.target.value)}>
            {states.map((item) => <option key={item}>{item}</option>)}
          </select>
          <input className="field" placeholder="Promo code" value={promo} onChange={(e) => setPromo(e.target.value)} />
          {quote && (
            <div className="rounded-2xl bg-cream p-3 text-sm">
              <p>Subtotal {money(quote.subtotal_cents)}{quote.promo_applied ? " · DEC39 applied" : ""}</p>
              <p>{quote.tax_label}: {money(quote.tax_cents)}</p>
              <p className="font-bold">Total {money(quote.total_cents)}</p>
            </div>
          )}
          <button className="btn btn-blush" type="submit">Place order to pay at studio</button>
          {done && <p className="text-sm font-bold text-[#2f6f4e]">{done}</p>}
        </form>
      )}
    </div>
  );
}
