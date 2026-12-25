"use client";

import { useCallback, useMemo, useState } from "react";
import AtelierHeader from "./AtelierHeader";
import StatCard from "./StatCard";
import InventoryView from "./InventoryView";
import HistoryView from "./HistoryView";
import ItemModal from "./ItemModal";
import MovementModal from "./MovementModal";
import ConfirmDialog from "./ConfirmDialog";
import {
  deleteItem,
  computeStats,
  lowStockItems,
  recordMovement,
  toCsv,
} from "@/lib/inventory";
import { downloadTextFile, formatCurrency } from "@/lib/format";
import { importState, useAtelierStore } from "@/lib/useAtelierStore";
import type { Item, MovementType } from "@/lib/types";
import type { ItemInput, MovementInput } from "@/lib/inventory";

export type View = "inventaire" | "historique";

export default function AtelierApp() {
  const { state, setState, ready, reset } = useAtelierStore();
  const [view, setView] = useState<View>("inventaire");
  const [editing, setEditing] = useState<Item | null>(null);
  const [creating, setCreating] = useState(false);
  const [moving, setMoving] = useState<{ item: Item; type: MovementType } | null>(null);
  const [deleting, setDeleting] = useState<Item | null>(null);
  const [alertFilterRequested, setAlertFilterRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stats = useMemo(() => computeStats(state), [state]);
  const alerts = useMemo(() => lowStockItems(state.items), [state.items]);

  const handleCreate = useCallback(
    (input: ItemInput) => {
      setState((prev) => ({
        ...prev,
        items: [
          { ...input, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
          ...prev.items,
        ],
      }));
      setCreating(false);
    },
    [setState],
  );

  const handleUpdate = useCallback(
    (input: ItemInput) => {
      if (!editing) return;
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === editing.id ? { ...item, ...input } : item,
        ),
      }));
      setEditing(null);
    },
    [editing, setState],
  );

  const handleMovement = useCallback(
    (input: MovementInput) => {
      const result = recordMovement(state, input);
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      setState(result.state);
      setMoving(null);
      return true;
    },
    [state, setState],
  );

  const handleDelete = useCallback(() => {
    if (!deleting) return;
    setState((prev) => deleteItem(prev, deleting.id));
    setDeleting(null);
  }, [deleting, setState]);

  const handleExportCsv = useCallback(() => {
    downloadTextFile("inventaire-atelier.csv", toCsv(state.items), "text/csv;charset=utf-8");
  }, [state.items]);

  const handleExportJson = useCallback(() => {
    downloadTextFile(
      "inventaire-atelier.json",
      JSON.stringify(state, null, 2),
      "application/json",
    );
  }, [state]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const raw = await file.text();
        const imported = importState(raw);
        if (!imported) {
          setError("Fichier invalide : importez un fichier JSON exporté depuis l'application.");
          return;
        }
        setState(imported);
      } catch {
        setError("Impossible de lire ce fichier.");
      }
    },
    [setState],
  );

  const handleReset = useCallback(() => {
    if (
      window.confirm(
        "Tout effacer ? Cette action supprime définitivement l'inventaire et l'historique.",
      )
    ) {
      reset();
    }
  }, [reset]);

  const handleViewAlerts = useCallback(() => {
    setAlertFilterRequested(true);
    setView("inventaire");
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <p className="text-sm font-medium text-slate-500">Chargement de l'atelier…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <AtelierHeader view={view} onViewChange={setView} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <section
          aria-label="Indicateurs de l'atelier"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
        >
          <StatCard label="Outils" value={String(stats.tools)} hint="références" />
          <StatCard label="Consommables" value={String(stats.consumables)} hint="références" />
          <StatCard label="Unités en stock" value={String(stats.totalUnits)} hint="toutes catégories" />
          <StatCard
            label="Alertes stock"
            value={String(stats.lowStock)}
            hint={stats.lowStock > 0 ? "sous le seuil" : "aucune alerte"}
            tone={stats.lowStock > 0 ? "warning" : "success"}
          />
          <StatCard
            label="Indisponibles"
            value={String(stats.unavailable)}
            hint="empruntés, maintenance, HS"
            tone={stats.unavailable > 0 ? "warning" : "neutral"}
          />
          <StatCard label="Valeur du stock" value={formatCurrency(stats.stockValue)} />
        </section>

        {alerts.length > 0 && view === "inventaire" && (
          <section
            aria-label="Réapprovisionnement"
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3"
          >
            <p className="text-sm font-semibold text-amber-900">
              {alerts.length} article{alerts.length > 1 ? "s" : ""} à réapprovisionner
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-amber-800">
              {alerts.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className="underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
                    onClick={() => setMoving({ item, type: "entree" })}
                  >
                    {item.name} ({item.quantity} {item.unit})
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-6">
          {view === "inventaire" ? (
            <InventoryView
              items={state.items}
              alertsOnlyRequested={alertFilterRequested}
              onAlertFilterConsumed={() => setAlertFilterRequested(false)}
              onCreate={() => setCreating(true)}
              onEdit={setEditing}
              onDelete={setDeleting}
              onMovement={(item, type) => setMoving({ item, type })}
              onExportCsv={handleExportCsv}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onReset={handleReset}
            />
          ) : (
            <HistoryView items={state.items} movements={state.movements} />
          )}
        </div>
      </main>

      {error && (
        <div
          role="alert"
          className="fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError(null)}
              className="font-semibold underline underline-offset-2"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {creating && (
        <ItemModal title="Nouvel article" onSubmit={handleCreate} onClose={() => setCreating(false)} />
      )}
      {editing && (
        <ItemModal
          title="Modifier l'article"
          item={editing}
          onSubmit={handleUpdate}
          onClose={() => setEditing(null)}
        />
      )}
      {moving && (
        <MovementModal
          item={moving.item}
          type={moving.type}
          onSubmit={handleMovement}
          onClose={() => setMoving(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer cet article ?"
          message={`« ${deleting.name} » et tout son historique seront définitivement supprimés.`}
          confirmLabel="Supprimer"
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
