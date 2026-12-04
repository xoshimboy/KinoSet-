import { useEffect, useState } from "react";

export type HistoryEntry = {
  id: string;
  title: string;
  poster: string | null;
  ts: number;
};

const KEY = "tasvr:history";
const MAX = 50;

function read(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function pushHistory(entry: Omit<HistoryEntry, "ts">) {
  if (typeof window === "undefined") return;
  const list = read().filter((h) => h.id !== entry.id);
  list.unshift({ ...entry, ts: Date.now() });
  localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  window.dispatchEvent(new Event("tasvr:history"));
}

export function useHistory() {
  const [items, setItems] = useState<HistoryEntry[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const refresh = () => setItems(read());
    refresh();
    setReady(true);
    window.addEventListener("tasvr:history", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("tasvr:history", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  const clear = () => {
    localStorage.removeItem(KEY);
    setItems([]);
    window.dispatchEvent(new Event("tasvr:history"));
  };
  return { items, clear, ready };
}
