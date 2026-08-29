"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/components/CategorySearchResults";

const STORAGE_KEY = "recent_categories";
const MAX_RECENTS = 5;

export function useRecentCategories() {
  const [recentCategories, setRecentCategories] = useState<Category[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    try {
      setRecentCategories(JSON.parse(saved));
    } catch (e) {
      console.error("Error parsing recent categories", e);
    }
  }, []);

  const saveRecent = (cat: Category) => {
    const next = [cat, ...recentCategories.filter((c) => c.slug !== cat.slug)].slice(0, MAX_RECENTS);
    setRecentCategories(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  return { recentCategories, saveRecent };
}
