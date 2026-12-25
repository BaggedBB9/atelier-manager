"use client";

import { useState } from "react";
import Modal, { Field } from "./Modal";
import type { Item } from "@/lib/types";
import { ITEM_CATEGORIES, ITEM_STATUSES } from "@/lib/types";
import type { ItemInput } from "@/lib/inventory";

const SUBCATEGORY_SUGGESTIONS = [
  "Électroportatif",
  "Outillage à main",
  "Mesure",
  "Abrasifs",
  "Visserie",
  "Équipement de protection",
];

export default function ItemModal({
  title,
  item,
  onSubmit,
  onClose,
}: {
  title: string;
  item?: Item;
  onSubmit: (input: ItemInput) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState<ItemInput>({
    name: item?.name ?? "",
    category: item?.category ?? "outil",
    subcategory: item?.subcategory ?? "",
    reference: item?.reference ?? "",
    location: item?.location ?? "",
    quantity: item?.quantity ?? 1,
    minQuantity: item?.minQuantity ?? 0,
    unit: item?.unit ?? "pièce",
    price: item?.price ?? 0,
    status: item?.status ?? "disponible",
    notes: item?.notes ?? "",
  });
  const [formError, setFormError] = useState<string | null>(null);

  const set = <K extends keyof ItemInput>(key: K, value: ItemInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError("Le nom de l'article est obligatoire.");
      return;
    }
    if (!Number.isInteger(form.quantity) || form.quantity < 0) {
      setFormError("La quantité doit être un entier positif ou nul.");
      return;
    }
    if (!Number.isInteger(form.minQuantity) || form.minQuantity < 0) {
      setFormError("Le seuil d'alerte doit être un entier positif ou nul.");
      return;
    }
    if (!Number.isFinite(form.price) || form.price < 0) {
      setFormError("Le prix doit être un montant positif ou nul.");
      return;
    }
    onSubmit({ ...form, name: form.name.trim() });
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field label="Nom" htmlFor="item-name">
          <input
            id="item-name"
            type="text"
            required
            value={form.name}
            onChange={(event) => set("name", event.target.value)}
            className={inputClass}
            placeholder="Ex. Perceuse visseuse 18 V"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Catégorie" htmlFor="item-category">
            <select
              id="item-category"
              value={form.category}
              onChange={(event) =>
                set("category", event.target.value as ItemInput["category"])
              }
              className={inputClass}
            >
              {ITEM_CATEGORIES.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sous-catégorie" htmlFor="item-subcategory">
            <input
              id="item-subcategory"
              type="text"
              value={form.subcategory}
              onChange={(event) => set("subcategory", event.target.value)}
              className={inputClass}
              placeholder="Ex. Électroportatif"
              list="subcategories-list"
            />
            <datalist id="subcategories-list">
              {SUBCATEGORY_SUGGESTIONS.map((suggestion) => (
                <option key={suggestion} value={suggestion} />
              ))}
            </datalist>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Référence" htmlFor="item-reference">
            <input
              id="item-reference"
              type="text"
              value={form.reference}
              onChange={(event) => set("reference", event.target.value)}
              className={inputClass}
              placeholder="Réf. interne ou fournisseur"
            />
          </Field>
          <Field label="Emplacement" htmlFor="item-location">
            <input
              id="item-location"
              type="text"
              value={form.location}
              onChange={(event) => set("location", event.target.value)}
              className={inputClass}
              placeholder="Ex. Armoire A / Rayon 1"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Quantité" htmlFor="item-quantity">
            <input
              id="item-quantity"
              type="number"
              min={0}
              step={1}
              value={form.quantity}
              onChange={(event) => set("quantity", Number(event.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Seuil d'alerte" htmlFor="item-min">
            <input
              id="item-min"
              type="number"
              min={0}
              step={1}
              value={form.minQuantity}
              onChange={(event) => set("minQuantity", Number(event.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Unité" htmlFor="item-unit">
            <input
              id="item-unit"
              type="text"
              value={form.unit}
              onChange={(event) => set("unit", event.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Prix unitaire (€)" htmlFor="item-price">
            <input
              id="item-price"
              type="number"
              min={0}
              step={0.01}
              value={form.price}
              onChange={(event) => set("price", Number(event.target.value))}
              className={inputClass}
            />
          </Field>
          <Field label="Statut" htmlFor="item-status">
            <select
              id="item-status"
              value={form.status}
              onChange={(event) =>
                set("status", event.target.value as ItemInput["status"])
              }
              className={inputClass}
            >
              {ITEM_STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Notes" htmlFor="item-notes">
          <textarea
            id="item-notes"
            rows={2}
            value={form.notes}
            onChange={(event) => set("notes", event.target.value)}
            className={inputClass}
            placeholder="Informations utiles (chargeur inclus, chantier, etc.)"
          />
        </Field>

        {formError && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {formError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Annuler
          </button>
          <button
            type="submit"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700"
          >
            {item ? "Enregistrer" : "Ajouter l'article"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
