import { describe, expect, it } from "vitest";
import {
  addItem,
  computeStats,
  deleteItem,
  filterItems,
  isLowStock,
  lowStockItems,
  movementsForItem,
  recordMovement,
  searchItems,
  sortByName,
  toCsv,
  updateItem,
} from "../src/lib/inventory";
import type { AppState } from "../src/lib/types";
import type { ItemInput } from "../src/lib/inventory";

const baseItem: ItemInput = {
  name: "Perceuse visseuse",
  category: "outil",
  subcategory: "Électroportatif",
  reference: "PWS-18V",
  location: "Armoire A",
  quantity: 3,
  minQuantity: 1,
  unit: "appareil",
  price: 10,
  status: "disponible",
  notes: "",
};

function stateWith(items: ItemInput[]): AppState {
  return items.reduce<AppState>(
    (state, input) => addItem(state, input),
    { items: [], movements: [] },
  );
}

describe("recordMovement", () => {
  it("incrémente le stock sur une entrée et journalise le mouvement", () => {
    const state = stateWith([baseItem]);
    const item = state.items[0];
    const result = recordMovement(state, {
      itemId: item.id,
      type: "entree",
      quantity: 2,
      person: "Karim",
      notes: "",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.items[0].quantity).toBe(5);
    expect(result.state.movements).toHaveLength(1);
    expect(result.state.movements[0]).toMatchObject({
      itemId: item.id,
      type: "entree",
      quantity: 2,
      person: "Karim",
    });
  });

  it("décrémente le stock sur une sortie", () => {
    const state = stateWith([baseItem]);
    const result = recordMovement(state, {
      itemId: state.items[0].id,
      type: "sortie",
      quantity: 1,
      person: "",
      notes: "",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.items[0].quantity).toBe(2);
  });

  it("refuse une sortie supérieure au stock disponible", () => {
    const state = stateWith([baseItem]);
    const result = recordMovement(state, {
      itemId: state.items[0].id,
      type: "sortie",
      quantity: 99,
      person: "",
      notes: "",
    });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error).toContain("Stock insuffisant");
  });

  it("refuse une quantité nulle ou négative", () => {
    const state = stateWith([baseItem]);
    const zero = recordMovement(state, {
      itemId: state.items[0].id,
      type: "sortie",
      quantity: 0,
      person: "",
      notes: "",
    });
    const negative = recordMovement(state, {
      itemId: state.items[0].id,
      type: "entree",
      quantity: -3,
      person: "",
      notes: "",
    });

    expect(zero.ok).toBe(false);
    expect(negative.ok).toBe(false);
    if (!zero.ok) expect(zero.error).toContain("entier supérieur à 0");
  });

  it("refuse un mouvement sur un article inexistant", () => {
    const state = stateWith([baseItem]);
    const result = recordMovement(state, {
      itemId: "inconnu",
      type: "entree",
      quantity: 1,
      person: "",
      notes: "",
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("introuvable");
  });

  it("passe l'état à « emprunté » quand un outil est sorti entièrement", () => {
    const state = stateWith([{ ...baseItem, quantity: 1 }]);
    const result = recordMovement(state, {
      itemId: state.items[0].id,
      type: "emprunt",
      quantity: 1,
      person: "Léa",
      notes: "Chantier",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.items[0].quantity).toBe(0);
    expect(result.state.items[0].status).toBe("emprunte");
  });

  it("repasse en « disponible » au retour d'un outil emprunté", () => {
    const state = stateWith([{ ...baseItem, quantity: 0, status: "emprunte" }]);
    const result = recordMovement(state, {
      itemId: state.items[0].id,
      type: "retour",
      quantity: 1,
      person: "Léa",
      notes: "",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.items[0].status).toBe("disponible");
    expect(result.state.items[0].quantity).toBe(1);
  });
});

describe("filtres et recherche", () => {
  const state = stateWith([
    baseItem,
    {
      ...baseItem,
      name: "Disques à tronçonner",
      category: "consommable",
      subcategory: "Abrasifs",
      quantity: 2,
      minQuantity: 10,
    },
    { ...baseItem, name: "Marteau", subcategory: "Outillage à main", status: "maintenance" },
  ]);

  it("trouve un article par nom, référence ou emplacement (insensible aux accents)", () => {
    expect(searchItems(state.items, "perceuse")).toHaveLength(1);
    expect(searchItems(state.items, "ELECTROPORTATIF")).toHaveLength(1);
    // Requête sans accent sur une donnée accentuée (« Outillage à main »).
    expect(searchItems(state.items, "outillage a main")).toHaveLength(1);
    expect(searchItems(state.items, "PWS-18V")).toHaveLength(3);
    expect(searchItems(state.items, "   ")).toHaveLength(3);
  });

  it("filtre par catégorie, statut et alertes", () => {
    expect(filterItems(state.items, { category: "consommable" })).toHaveLength(1);
    expect(filterItems(state.items, { category: "outil" })).toHaveLength(2);
    expect(filterItems(state.items, { status: "maintenance" })).toHaveLength(1);
    expect(filterItems(state.items, { alertsOnly: true }).map((i) => i.name)).toEqual([
      "Disques à tronçonner",
    ]);
    expect(filterItems(state.items, { category: "tous", status: "tous" })).toHaveLength(3);
  });

  it("signale les articles au seuil d'alerte", () => {
    const low = lowStockItems(state.items);
    expect(low.map((i) => i.name)).toEqual(["Disques à tronçonner"]);
    expect(isLowStock(state.items[0])).toBe(false);
  });

  it("trie les articles par nom en ignorant la casse", () => {
    const names = sortByName(state.items).map((i) => i.name);
    expect(names).toEqual(["Disques à tronçonner", "Marteau", "Perceuse visseuse"]);
  });
});

describe("modification et suppression", () => {
  it("met à jour un article sans toucher aux autres", () => {
    const state = stateWith([baseItem, { ...baseItem, name: "Marteau" }]);
    const target = state.items.find((i) => i.name === "Marteau");
    if (!target) throw new Error("article de test introuvable");
    const updated = updateItem(state, target.id, { quantity: 7, status: "hors-service" });

    const changed = updated.items.find((i) => i.id === target.id);
    const other = updated.items.find((i) => i.id !== target.id);
    expect(changed).toMatchObject({ name: "Marteau", quantity: 7, status: "hors-service" });
    expect(other).toMatchObject({ name: "Perceuse visseuse", quantity: 3 });
    expect(updated.items).toHaveLength(2);
  });

  it("supprime l'article et tous ses mouvements", () => {
    const state = stateWith([baseItem, { ...baseItem, name: "Marteau" }]);
    const target = state.items.find((i) => i.name === "Perceuse visseuse");
    const other = state.items.find((i) => i.name === "Marteau");
    if (!target || !other) throw new Error("articles de test introuvables");
    const otherId = other.id;

    const moved = recordMovement(state, {
      itemId: target.id,
      type: "sortie",
      quantity: 1,
      person: "",
      notes: "",
    });
    const movedOther = moved.ok
      ? recordMovement(moved.state, {
          itemId: otherId,
          type: "sortie",
          quantity: 1,
          person: "",
          notes: "",
        })
      : moved;
    if (!movedOther.ok) throw new Error("mouvement refusé");
    expect(movedOther.state.movements).toHaveLength(2);

    const cleared = deleteItem(movedOther.state, target.id);
    expect(cleared.items).toHaveLength(1);
    expect(cleared.movements).toHaveLength(1);
    expect(movementsForItem(cleared, target.id)).toEqual([]);
  });
});

describe("statistiques et exports", () => {
  it("calcule les indicateurs de l'atelier", () => {
    const state = stateWith([
      baseItem,
      {
        ...baseItem,
        name: "Vis",
        category: "consommable",
        quantity: 50,
        minQuantity: 100,
        price: 0.5,
        status: "emprunte",
      },
      { ...baseItem, name: "Scie", quantity: 0, minQuantity: 0, status: "maintenance" },
    ]);
    const stats = computeStats(state);
    expect(stats).toEqual({
      tools: 2,
      consumables: 1,
      totalUnits: 53,
      lowStock: 2,
      unavailable: 2,
      stockValue: 55,
    });
  });

  it("gère un atelier vide", () => {
    expect(computeStats({ items: [], movements: [] })).toEqual({
      tools: 0,
      consumables: 0,
      totalUnits: 0,
      lowStock: 0,
      unavailable: 0,
      stockValue: 0,
    });
  });

  it("exporte l'inventaire au format CSV", () => {
    const state = stateWith([baseItem, { ...baseItem, name: "Marteau; spécial", price: 1.5 }]);
    const lines = toCsv(state.items).split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toContain("Nom;Catégorie");
    expect(lines[1]).toContain("Marteau; spécial");
    expect(lines[1]).toContain('"Marteau; spécial"');
    expect(lines[1]).toContain("1,50");
    expect(lines[2]).toContain("Perceuse visseuse");
  });
});
