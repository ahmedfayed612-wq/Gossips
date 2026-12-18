"use client";
import { useState } from "react";
import { cart } from "@/lib/client/cart";
import { track } from "@/lib/client/track";

export function PairButton({ drink, pastry, label, done }: { drink: { id: string; defaults: string[] }; pastry: { id: string; defaults: string[] }; label: string; done: string }) {
  const [added, setAdded] = useState(false);
  return (
    <button
      onClick={() => {
        cart.add({ itemId: drink.id, quantity: 1, modifierIds: drink.defaults, notes: "" });
        cart.add({ itemId: pastry.id, quantity: 1, modifierIds: pastry.defaults, notes: "" });
        cart.acceptPairing();
        track("pairing_accepted", { source: "home" });
        setAdded(true);
      }}
      className="fast min-h-11 rounded-full border border-ink px-5 text-sm active:scale-[0.98]"
    >
      {added ? done : label}
    </button>
  );
}
