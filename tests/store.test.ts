import { describe, expect, it } from "vitest";
import {
  emptyState,
  isAppState,
  seedState,
} from "../src/lib/inventory";
import { STORAGE_KEY, importState, loadState, saveState } from "../src/lib/useAtelierStore";

describe("persistance de l'état", () => {
  it("fournit des données d'exemple cohérentes à la première ouverture", () => {
    const seed = seedState();
    expect(isAppState(seed)).toBe(true);
    expect(seed.items.length).toBeGreaterThan(0);
    expect(seed.items.some((i) => i.category === "consommable")).toBe(true);
    expect(seed.items.some((i) => i.category === "outil")).toBe(true);
  });

  it("recharge l'état enregistré dans le stockage local", () => {
    const state = emptyState();
    saveState(state);
    expect(loadState()).toEqual(state);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it("retombe sur les données d'exemple si le stockage est corrompu", () => {
    window.localStorage.setItem(STORAGE_KEY, "{invalide");
    expect(loadState().items.length).toBeGreaterThan(0);

    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items: "x" }));
    expect(loadState().items.length).toBeGreaterThan(0);
  });

  it("valide la structure d'un état importé", () => {
    expect(isAppState(emptyState())).toBe(true);
    expect(isAppState({ items: [{ id: 1 }], movements: [] })).toBe(false);
    expect(isAppState(null)).toBe(false);

    expect(importState(JSON.stringify(emptyState()))).not.toBeNull();
    expect(importState("ceci n'est pas du JSON")).toBeNull();
    expect(importState(JSON.stringify({ items: [] }))).toBeNull();
    // Un état vide mais bien formé est accepté (inventaire réinitialisé).
    expect(importState(JSON.stringify({ items: [], movements: [] }))).toEqual(emptyState());
  });
});
