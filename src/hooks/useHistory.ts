"use client";

import { useState, useEffect, useCallback } from "react";

export interface HistoryEntry {
  id: string;
  title: string;
  authors: string[];
  year: number;
  venue: string;
  citationCount: number;
  mode: "fast" | "deep";
  timestamp: number;
  score?: number; // paper intelligence score if available
}

const STORAGE_KEY = "excavator_history";
const MAX_ENTRIES = 50;

export function useHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setHistory(JSON.parse(stored));
      }
    } catch {
      // localStorage unavailable or corrupt
    }
  }, []);

  const addEntry = useCallback((entry: Omit<HistoryEntry, "timestamp">) => {
    setHistory((prev) => {
      // Deduplicate by ID
      const filtered = prev.filter((h) => h.id !== entry.id);
      const updated = [{ ...entry, timestamp: Date.now() }, ...filtered].slice(
        0,
        MAX_ENTRIES
      );
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const removeEntry = useCallback((id: string) => {
    setHistory((prev) => {
      const updated = prev.filter((h) => h.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return { history, addEntry, removeEntry, clearHistory };
}
