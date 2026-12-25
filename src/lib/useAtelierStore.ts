import { useCallback, useEffect, useState } from "react";
import { emptyState, isAppState, seedState } from "./inventory";
import type { AppState } from "./types";

export const STORAGE_KEY = "atelier-manager-state-v1";

function parseState(raw: string | null): AppState {
  if (!raw) return seedState();
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAppState(parsed) ? parsed : seedState();
  } catch {
    return seedState();
  }
}

export function loadState(): AppState {
  try {
    return parseState(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return seedState();
  }
}

export function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Stockage local plein ou désactivé : l'application reste utilisable en mémoire.
  }
}

export function importState(raw: string): AppState | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return isAppState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** État de l'atelier, conservé dans le stockage local du navigateur. */
export function useAtelierStore() {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setState(loadState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveState(state);
  }, [state, ready]);

  const reset = useCallback(() => setState(emptyState()), []);

  return { state, setState, ready, reset };
}
