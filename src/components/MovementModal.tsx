"use client";

import { useState } from "react";
import Modal, { Field } from "./Modal";
import type { MovementInput } from "@/lib/inventory";
import { MOVEMENT_TYPES } from "@/lib/types";
import type { Item, MovementType } from "@/lib/types";

export type MovementFormInput = MovementInput;

export default function MovementModal({
  item,
  type,
  onSubmit,
  onClose,
}: {
  item: Item;
  type: MovementType;
  onSubmit: (input: MovementFormInput) => boolean;
  onClose: () => void;
}) {
  const [movementType, setMovementType] = useState<MovementType>(type);
  const [quantity, setQuantity] = useState(1);
  const [person, setPerson] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const ok = onSubmit({
      itemId: item.id,
      type: movementType,
      quantity,
      person: person.trim(),
      notes: notes.trim(),
    });
    if (!ok) {
      setFormError("Le mouvement a été refusé (voir le message affiché).");
    }
  };

  const inputClass =
    "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

  return (
    <Modal title={`Mouvement de stock — ${item.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
          Stock actuel :{" "}
          <span className="font-bold text-slate-900">{item.quantity}</span> {item.unit}
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type de mouvement" htmlFor="movement-type">
            <select
              id="movement-type"
              value={movementType}
              onChange={(event) => setMovementType(event.target.value as MovementType)}
              className={inputClass}
            >
              {MOVEMENT_TYPES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantité" htmlFor="movement-quantity">
            <input
              id="movement-quantity"
              type="number"
              min={1}
              step={1}
              required
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
              className={inputClass}
            />
          </Field>
        </div>

        <Field label="Personne" htmlFor="movement-person">
          <input
            id="movement-person"
            type="text"
            value={person}
            onChange={(event) => setPerson(event.target.value)}
            className={inputClass}
            placeholder="Qui emprunte / restitue ?"
          />
        </Field>

        <Field label="Notes" htmlFor="movement-notes">
          <input
            id="movement-notes"
            type="text"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className={inputClass}
            placeholder="Chantier, motif, etc."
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
            Valider
          </button>
        </div>
      </form>
    </Modal>
  );
}
