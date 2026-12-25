export type ItemCategory = "outil" | "consommable";

export type ItemStatus = "disponible" | "emprunte" | "maintenance" | "hors-service";

export type MovementType = "entree" | "sortie" | "emprunt" | "retour";

export interface Item {
  id: string;
  name: string;
  category: ItemCategory;
  subcategory: string;
  reference: string;
  location: string;
  quantity: number;
  minQuantity: number;
  unit: string;
  price: number;
  status: ItemStatus;
  notes: string;
  createdAt: string;
}

export interface Movement {
  id: string;
  itemId: string;
  type: MovementType;
  quantity: number;
  date: string;
  person: string;
  notes: string;
}

export interface AppState {
  items: Item[];
  movements: Movement[];
}

export const ITEM_CATEGORIES: ReadonlyArray<{ value: ItemCategory; label: string }> = [
  { value: "outil", label: "Outil" },
  { value: "consommable", label: "Consommable" },
];

export const ITEM_STATUSES: ReadonlyArray<{ value: ItemStatus; label: string }> = [
  { value: "disponible", label: "Disponible" },
  { value: "emprunte", label: "Emprunté" },
  { value: "maintenance", label: "En maintenance" },
  { value: "hors-service", label: "Hors service" },
];

export const MOVEMENT_TYPES: ReadonlyArray<{ value: MovementType; label: string }> = [
  { value: "entree", label: "Entrée" },
  { value: "sortie", label: "Sortie" },
  { value: "emprunt", label: "Emprunt" },
  { value: "retour", label: "Retour" },
];

export const categoryLabel = (category: ItemCategory): string =>
  ITEM_CATEGORIES.find((c) => c.value === category)?.label ?? category;

export const statusLabel = (status: ItemStatus): string =>
  ITEM_STATUSES.find((s) => s.value === status)?.label ?? status;

export const movementLabel = (type: MovementType): string =>
  MOVEMENT_TYPES.find((m) => m.value === type)?.label ?? type;
