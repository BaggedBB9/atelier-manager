"use client";

import { useEffect, useMemo, useState } from "react";
import {
  filterItems,
  isLowStock,
  searchItems,
  sortByName,
  subcategoriesOf,
} from "@/lib/inventory";
import {
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  categoryLabel,
  statusLabel,
} from "@/lib/types";
import type { Item, ItemCategory, ItemStatus, MovementType } from "@/lib/types";

interface Props {
  items: Item[];
  alertsOnlyRequested: boolean;
  onAlertFilterConsumed: () => void;
  onCreate: () => void;
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
  onMovement: (item: Item, type: MovementType) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onReset: () => void;
}

type CategoryFilter = ItemCategory | "tous";
type StatusFilter = ItemStatus | "tous";

export default function InventoryView({
  items,
  alertsOnlyRequested,
  onAlertFilterConsumed,
  onCreate,
  onEdit,
  onDelete,
  onMovement,
  onExportCsv,
  onExportJson,
  onImportJson,
  onReset,
}: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("tous");
  const [status, setStatus] = useState<StatusFilter>("tous");
  const [alertsOnly, setAlertsOnly] = useState(false);
  const [subcategory, setSubcategory] = useState("toutes");

  useEffect(() => {
    if (alertsOnlyRequested) {
      setAlertsOnly(true);
      setCategory("tous");
      setStatus("tous");
      onAlertFilterConsumed();
    }
  }, [alertsOnlyRequested, onAlertFilterConsumed]);

  const subcategories = useMemo(() => subcategoriesOf(items), [items]);

  const visible = useMemo(() => {
    const filtered = filterItems(
      searchItems(items, query),
      { category, status, alertsOnly },
    ).filter((item) => subcategory === "toutes" || item.subcategory === subcategory);
    return sortByName(filtered);
  }, [items, query, category, status, alertsOnly, subcategory]);

  return (
    <section aria-label="Inventaire" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-900">Inventaire</h2>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </button>
          <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Importer JSON
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImportJson(file);
                event.target.value = "";
              }}
            />
          </label>
          <button
            type="button"
            onClick={onExportJson}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Sauvegarde JSON
          </button>
          <button
            type="button"
            onClick={onCreate}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-brand-700"
          >
            + Nouvel article
          </button>
        </div>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2">
          <label htmlFor="search" className="sr-only">
            Rechercher un article
          </label>
          <input
            id="search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Nom, référence, emplacement…"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
          />
        </div>
        <SelectField
          label="Catégorie"
          value={category}
          onChange={(value) => setCategory(value as CategoryFilter)}
          options={[
            { value: "tous", label: "Toutes" },
            ...ITEM_CATEGORIES.map((c) => ({ value: c.value, label: c.label })),
          ]}
        />
        <SelectField
          label="Sous-catégorie"
          value={subcategory}
          onChange={setSubcategory}
          options={[
            { value: "toutes", label: "Toutes" },
            ...subcategories.map((s) => ({ value: s, label: s })),
          ]}
        />
        <SelectField
          label="Statut"
          value={status}
          onChange={(value) => setStatus(value as StatusFilter)}
          options={[
            { value: "tous", label: "Tous" },
            ...ITEM_STATUSES.map((s) => ({ value: s.value, label: s.label })),
          ]}
        />
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
        <input
          type="checkbox"
          checked={alertsOnly}
          onChange={(event) => setAlertsOnly(event.target.checked)}
          className="h-4 w-4 accent-brand-600"
        />
        Alertes de stock uniquement
      </label>

      <p className="text-sm text-slate-500">
        {visible.length} article{visible.length > 1 ? "s" : ""} affiché{visible.length > 1 ? "s" : ""}
        {` sur ${items.length}`}
      </p>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-700">Votre inventaire est vide</p>
          <p className="mt-1 text-sm text-slate-500">
            Ajoutez votre premier outil ou consommable pour commencer.
          </p>
          <button
            type="button"
            onClick={onCreate}
            className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
          >
            + Nouvel article
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm text-slate-500">Aucun article ne correspond à ces filtres.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-4 py-3">Article</th>
                <th scope="col" className="px-4 py-3">Catégorie</th>
                <th scope="col" className="px-4 py-3">Emplacement</th>
                <th scope="col" className="px-4 py-3 text-right">Stock</th>
                <th scope="col" className="px-4 py-3">Statut</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((item) => {
                const low = isLowStock(item);
                return (
                  <tr key={item.id} className="align-middle hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Réf. {item.reference || "—"} · {item.subcategory || categoryLabel(item.category)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.category === "outil"
                            ? "bg-sky-100 text-sky-800"
                            : "bg-violet-100 text-violet-800"
                        }`}
                      >
                        {categoryLabel(item.category)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{item.location || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`font-bold tabular-nums ${low ? "text-amber-700" : "text-slate-900"}`}
                      >
                        {item.quantity}
                      </span>
                      <span className="text-xs text-slate-500"> {item.unit}</span>
                      {low && item.minQuantity > 0 && (
                        <p className="text-xs font-medium text-amber-700">
                          seuil {item.minQuantity}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={statusClass(item.status)}>{statusLabel(item.status)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <ActionButton
                          label="Entrée"
                          onClick={() => onMovement(item, "entree")}
                        />
                        <ActionButton
                          label="Sortie"
                          onClick={() => onMovement(item, "sortie")}
                        />
                        <ActionButton label="Modifier" onClick={() => onEdit(item)} subtle />
                        <ActionButton
                          label="Supprimer"
                          onClick={() => onDelete(item)}
                          subtle
                          danger
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-medium text-slate-400 underline underline-offset-2 hover:text-red-600"
        >
          Réinitialiser l'atelier
        </button>
      </div>
    </section>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ActionButton({
  label,
  onClick,
  subtle,
  danger,
}: {
  label: string;
  onClick: () => void;
  subtle?: boolean;
  danger?: boolean;
}) {
  const base = "rounded-md px-2.5 py-1.5 text-xs font-semibold transition";
  const style = danger
    ? "text-red-700 hover:bg-red-50"
    : subtle
      ? "text-slate-600 hover:bg-slate-100"
      : "bg-slate-900 text-white hover:bg-slate-700";
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`${base} ${style}`}>
      {label}
    </button>
  );
}

function statusClass(status: ItemStatus): string {
  switch (status) {
    case "disponible":
      return "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800";
    case "emprunte":
      return "inline-flex rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800";
    case "maintenance":
      return "inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800";
    default:
      return "inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700";
  }
}
