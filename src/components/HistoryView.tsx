"use client";

import { useMemo, useState } from "react";
import { MOVEMENT_TYPES, movementLabel } from "@/lib/types";
import { formatDate } from "@/lib/format";
import type { Item, Movement, MovementType } from "@/lib/types";

export default function HistoryView({
  items,
  movements,
}: {
  items: Item[];
  movements: Movement[];
}) {
  const [typeFilter, setTypeFilter] = useState<MovementType | "tous">("tous");
  const [itemFilter, setItemFilter] = useState("tous");

  const itemById = useMemo(
    () => new Map(items.map((item) => [item.id, item])),
    [items],
  );

  const visible = useMemo(
    () =>
      movements
        .filter((m) => typeFilter === "tous" || m.type === typeFilter)
        .filter((m) => itemFilter === "tous" || m.itemId === itemFilter)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [movements, typeFilter, itemFilter],
  );

  const movedItems = useMemo(
    () =>
      items
        .filter((item) => movements.some((m) => m.itemId === item.id))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [items, movements],
  );

  return (
    <section aria-label="Historique des mouvements" className="space-y-4">
      <h2 className="text-lg font-bold text-slate-900">Historique des mouvements</h2>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Type
          </span>
          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as MovementType | "tous")}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            <option value="tous">Tous</option>
            {MOVEMENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Article
          </span>
          <select
            value={itemFilter}
            onChange={(event) => setItemFilter(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          >
            <option value="tous">Tous</option>
            {movedItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {movements.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">
            Aucun mouvement enregistré. Les entrées, sorties, emprunts et retours apparaîtront ici.
          </p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">Aucun mouvement ne correspond à ces filtres.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Date</th>
                <th scope="col" className="px-4 py-3">Type</th>
                <th scope="col" className="px-4 py-3">Article</th>
                <th scope="col" className="px-4 py-3 text-right">Qté</th>
                <th scope="col" className="px-4 py-3">Personne</th>
                <th scope="col" className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((movement) => {
                const item = itemById.get(movement.itemId);
                const positive = movement.type === "entree" || movement.type === "retour";
                return (
                  <tr key={movement.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-600">{formatDate(movement.date)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          positive
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {movementLabel(movement.type)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {item?.name ?? "Article supprimé"}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-bold tabular-nums ${
                        positive ? "text-emerald-700" : "text-rose-700"
                      }`}
                    >
                      {positive ? "+" : "−"}
                      {movement.quantity}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{movement.person || "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{movement.notes || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
