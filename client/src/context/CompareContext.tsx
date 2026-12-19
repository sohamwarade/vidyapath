import React, { createContext, useContext, useState, useEffect } from 'react';
import { useToast } from './ToastContext';

export interface CompareItem {
  id: string;
  slug: string;
  name: string;
  shortName?: string | null;
}

interface CompareContextValue {
  items: CompareItem[];
  toggleCompare: (item: CompareItem) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  isInCompare: (id: string) => boolean;
}

const KEY = 'vidyapath_compare_ids';
const CompareContext = createContext<CompareContextValue | null>(null);

export const CompareProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [items, setItems] = useState<CompareItem[]>(() => {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items]);

  const toggleCompare = (item: CompareItem) => {
    setItems((prev) => {
      if (prev.some((p) => p.id === item.id)) {
        showToast(`Removed ${item.shortName || item.name} from comparison`, 'info');
        return prev.filter((p) => p.id !== item.id);
      }
      if (prev.length >= 4) {
        showToast('You can compare up to 4 colleges at a time.', 'error');
        return prev;
      }
      showToast(`Added ${item.shortName || item.name} to comparison`, 'success');
      return [...prev, item];
    });
  };

  const removeCompare = (id: string) => setItems((prev) => prev.filter((p) => p.id !== id));
  const clearCompare = () => setItems([]);
  const isInCompare = (id: string) => items.some((p) => p.id === id);

  return (
    <CompareContext.Provider value={{ items, toggleCompare, removeCompare, clearCompare, isInCompare }}>
      {children}
    </CompareContext.Provider>
  );
};

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error('useCompare must be used inside CompareProvider');
  return ctx;
}
