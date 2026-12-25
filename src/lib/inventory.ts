import { categoryLabel, statusLabel } from "./types";
import type {
  AppState,
  Item,
  ItemCategory,
  ItemStatus,
  Movement,
  MovementType,
} from "./types";

export type ItemInput = Omit<Item, "id" | "createdAt">;
export type MovementInput = Omit<Movement, "id" | "date"> & { date?: string };

export type Result =
  | { ok: true; state: AppState }
  | { ok: false; error: string };

/** Données d'exemple affichées à la première ouverture. */
export function seedState(): AppState {
  const now = new Date().toISOString();
  const items: Item[] = [
    {
      id: "seed-perceuse",
      name: "Perceuse visseuse 18 V",
      category: "outil",
      subcategory: "Électroportatif",
      reference: "PWS-18V",
      location: "Armoire A / Rayon 1",
      quantity: 2,
      minQuantity: 1,
      unit: "appareil",
      price: 159,
      status: "disponible",
      notes: "2 batteries et chargeur dans le coffret.",
      createdAt: now,
    },
    {
      id: "seed-jeu-cles",
      name: "Jeu de clés mixtes (8-19 mm)",
      category: "outil",
      subcategory: "Outillage à main",
      reference: "JCM-12P",
      location: "Armoire A / Rayon 2",
      quantity: 3,
      minQuantity: 1,
      unit: "jeu",
      price: 34,
      status: "disponible",
      notes: "",
      createdAt: now,
    },
    {
      id: "seed-disques",
      name: "Disques à tronçonner 125 mm",
      category: "consommable",
      subcategory: "Abrasifs",
      reference: "DTR-125",
      location: "Rayonnage B / Casier 3",
      quantity: 4,
      minQuantity: 10,
      unit: "disque",
      price: 1.2,
      status: "disponible",
      notes: "Commande à relancer chez le fournisseur habituel.",
      createdAt: now,
    },
    {
      id: "seed-vis",
      name: "Vis à bois Torsion 5 x 60 mm",
      category: "consommable",
      subcategory: "Visserie",
      reference: "VZ-560",
      location: "Rayonnage B / Casier 1",
      quantity: 250,
      minQuantity: 100,
      unit: "vis",
      price: 0.04,
      status: "disponible",
      notes: "",
      createdAt: now,
    },
    {
      id: "seed-gants",
      name: "Gants de manipulation nitrile (T9)",
      category: "consommable",
      subcategory: "Équipement de protection",
      reference: "GNT-N9",
      location: "Rayonnage B / Casier 5",
      quantity: 6,
      minQuantity: 12,
      unit: "paire",
      price: 1.9,
      status: "disponible",
      notes: "",
      createdAt: now,
    },
    {
      id: "seed-scie",
      name: "Scie sauteuse",
      category: "outil",
      subcategory: "Électroportatif",
      reference: "SSB-700",
      location: "Armoire A / Rayon 1",
      quantity: 1,
      minQuantity: 0,
      unit: "appareil",
      price: 89,
      status: "emprunte",
      notes: "Prêtée sur le chantier de la rue des Lilas.",
      createdAt: now,
    },
  ];

  return { items, movements: [] };
}

export function emptyState(): AppState {
  return { items: [], movements: [] };
}

export function isAppState(value: unknown): value is AppState {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<AppState>;
  return (
    Array.isArray(record.items) &&
    Array.isArray(record.movements) &&
    record.items.every(
      (i) =>
        typeof i === "object" &&
        i !== null &&
        typeof i.id === "string" &&
        typeof i.name === "string" &&
        typeof i.quantity === "number",
    ) &&
    record.movements.every(
      (m) =>
        typeof m === "object" &&
        m !== null &&
        typeof m.id === "string" &&
        typeof m.itemId === "string" &&
        typeof m.quantity === "number",
    )
  );
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function todayISO(): string {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Objets (outils + consommables)
// ---------------------------------------------------------------------------

export function addItem(state: AppState, input: ItemInput): AppState {
  const item: Item = { ...input, id: createId(), createdAt: todayISO() };
  return { ...state, items: [item, ...state.items] };
}

export function updateItem(
  state: AppState,
  id: string,
  patch: Partial<ItemInput>,
): AppState {
  return {
    ...state,
    items: state.items.map((item) =>
      item.id === id ? { ...item, ...patch } : item,
    ),
  };
}

/** Supprime un objet et l'historique de ses mouvements. */
export function deleteItem(state: AppState, id: string): AppState {
  return {
    items: state.items.filter((item) => item.id !== id),
    movements: state.movements.filter((m) => m.itemId !== id),
  };
}

export function findItem(state: AppState, id: string): Item | undefined {
  return state.items.find((item) => item.id === id);
}

// ---------------------------------------------------------------------------
// Mouvements de stock
// ---------------------------------------------------------------------------

export function quantityDelta(type: MovementType, quantity: number): number {
  return type === "entree" || type === "retour" ? quantity : -quantity;
}

function nextStatus(
  current: ItemStatus,
  type: MovementType,
  newQuantity: number,
): ItemStatus {
  if (type === "emprunt" && newQuantity === 0) return "emprunte";
  if (type === "retour" && current === "emprunte") return "disponible";
  return current;
}

export function recordMovement(state: AppState, input: MovementInput): Result {
  const item = findItem(state, input.itemId);
  if (!item) return { ok: false, error: "Objet introuvable." };

  const quantity = Math.floor(input.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return { ok: false, error: "La quantité doit être un entier supérieur à 0." };
  }

  const newQuantity = item.quantity + quantityDelta(input.type, quantity);
  if (newQuantity < 0) {
    return {
      ok: false,
      error: `Stock insuffisant : ${item.quantity} ${item.unit}(s) disponible(s).`,
    };
  }

  const movement: Movement = {
    ...input,
    id: createId(),
    quantity,
    date: input.date || todayISO(),
  };

  return {
    ok: true,
    state: {
      items: state.items.map((i) =>
        i.id === item.id
          ? {
              ...i,
              quantity: newQuantity,
              status: nextStatus(i.status, input.type, newQuantity),
            }
          : i,
      ),
      movements: [movement, ...state.movements],
    },
  };
}

export function movementsForItem(state: AppState, itemId: string): Movement[] {
  return state.movements.filter((m) => m.itemId === itemId);
}

// ---------------------------------------------------------------------------
// Recherches, filtres et indicateurs
// ---------------------------------------------------------------------------

export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function searchItems(items: Item[], query: string): Item[] {
  const needle = normalize(query.trim());
  if (!needle) return items;
  return items.filter((item) =>
    [item.name, item.reference, item.subcategory, item.location, item.notes]
      .some((field) => normalize(field).includes(needle)),
  );
}

export interface ItemFilters {
  category?: ItemCategory | "tous";
  status?: ItemStatus | "tous";
  alertsOnly?: boolean;
}

export function filterItems(items: Item[], filters: ItemFilters): Item[] {
  return items.filter((item) => {
    if (filters.category && filters.category !== "tous" && item.category !== filters.category) {
      return false;
    }
    if (filters.status && filters.status !== "tous" && item.status !== filters.status) {
      return false;
    }
    if (filters.alertsOnly && !isLowStock(item)) return false;
    return true;
  });
}

export function isLowStock(item: Item): boolean {
  return item.quantity <= item.minQuantity;
}

export function lowStockItems(items: Item[]): Item[] {
  return items.filter(isLowStock);
}

export function sortByName(items: Item[]): Item[] {
  return [...items].sort((a, b) => normalize(a.name).localeCompare(normalize(b.name)));
}

export interface Stats {
  tools: number;
  consumables: number;
  totalUnits: number;
  lowStock: number;
  unavailable: number;
  stockValue: number;
}

export function computeStats(state: AppState): Stats {
  return state.items.reduce<Stats>(
    (acc, item) => {
      acc.totalUnits += item.quantity;
      acc.stockValue += item.quantity * item.price;
      if (item.category === "outil") acc.tools += 1;
      else acc.consumables += 1;
      if (isLowStock(item)) acc.lowStock += 1;
      if (item.status !== "disponible") acc.unavailable += 1;
      return acc;
    },
    { tools: 0, consumables: 0, totalUnits: 0, lowStock: 0, unavailable: 0, stockValue: 0 },
  );
}

export function subcategoriesOf(items: Item[]): string[] {
  return Array.from(new Set(items.map((i) => i.subcategory).filter(Boolean))).sort();
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------

function csvCell(value: string | number): string {
  const text = String(value);
  return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(items: Item[]): string {
  const header = [
    "Nom",
    "Catégorie",
    "Sous-catégorie",
    "Référence",
    "Emplacement",
    "Quantité",
    "Unité",
    "Seuil d'alerte",
    "Prix unitaire (€)",
    "Statut",
    "Notes",
  ];
  const rows = sortByName(items).map((item) =>
    [
      item.name,
      categoryLabel(item.category),
      item.subcategory,
      item.reference,
      item.location,
      item.quantity,
      item.unit,
      item.minQuantity,
      item.price.toFixed(2).replace(".", ","),
      statusLabel(item.status),
      item.notes,
    ]
      .map(csvCell)
      .join(";"),
  );
  return [header.join(";"), ...rows].join("\r\n");
}
