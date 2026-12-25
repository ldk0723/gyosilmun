'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_TOUR_ITEMS,
  TOUR_STORAGE_KEY,
  parseTourState,
  removeTourItem,
  upsertTourItem,
  type TourItem,
  type TourState,
} from '@/lib/tour-store';

const TOUR_UPDATED_EVENT = 'gyosilmun:tour-updated';
const EMPTY_TOUR_STATE: TourState = { version: 1, updatedAt: '', items: [] };

function isQuotaError(err: unknown): boolean {
  if (typeof DOMException !== 'undefined' && err instanceof DOMException) {
    return (
      err.name === 'QuotaExceededError' ||
      err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
      err.code === 22 ||
      err.code === 1014
    );
  }
  return false;
}

function readTourStateFromStorage(): { state: TourState; warning: string | null } {
  try {
    const raw = window.localStorage.getItem(TOUR_STORAGE_KEY);
    return { state: parseTourState(raw), warning: null };
  } catch {
    return {
      state: EMPTY_TOUR_STATE,
      warning: '브라우저 저장소에 접근할 수 없어 투어 목록이 현재 화면에만 유지됩니다.',
    };
  }
}

function writeTourStateToStorage(next: TourState): string | null {
  try {
    window.localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(next));
    return null;
  } catch (err) {
    if (isQuotaError(err)) {
      return '저장 공간이 부족해 투어 변경 사항을 브라우저에 저장하지 못했습니다. 다른 항목을 정리하거나 메모를 줄여 주세요.';
    }
    return '브라우저 저장소에 저장할 수 없어 변경 사항이 현재 화면에만 유지됩니다.';
  }
}

export function useTourStore() {
  const [state, setState] = useState<TourState>(EMPTY_TOUR_STATE);
  const [ready, setReady] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);
  const stateRef = useRef<TourState>(EMPTY_TOUR_STATE);
  const ignoringSelfEventRef = useRef(false);

  const commit = useCallback((next: TourState) => {
    stateRef.current = next;
    setState(next);

    if (typeof window === 'undefined') return;

    const warning = writeTourStateToStorage(next);
    setStorageWarning(warning);

    if (warning === null) {
      ignoringSelfEventRef.current = true;
      try {
        window.dispatchEvent(new Event(TOUR_UPDATED_EVENT));
      } finally {
        ignoringSelfEventRef.current = false;
      }
    }
  }, []);

  useEffect(() => {
    const initial = readTourStateFromStorage();
    stateRef.current = initial.state;
    setState(initial.state);
    setStorageWarning(initial.warning);
    setReady(true);

    const syncFromStorage = () => {
      const latest = readTourStateFromStorage();
      if (latest.warning !== null) {
        setStorageWarning(latest.warning);
        return;
      }
      stateRef.current = latest.state;
      setState(latest.state);
      setStorageWarning(null);
    };

    const onTourUpdated = () => {
      if (ignoringSelfEventRef.current) return;
      syncFromStorage();
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== TOUR_STORAGE_KEY) return;
      syncFromStorage();
    };

    window.addEventListener(TOUR_UPDATED_EVENT, onTourUpdated);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(TOUR_UPDATED_EVENT, onTourUpdated);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const addOrUpdate = useCallback(
    (item: TourItem): boolean => {
      const current = stateRef.current;
      const next = upsertTourItem(current, item);
      if (next === current) return false;
      commit(next);
      return true;
    },
    [commit],
  );

  const patchItem = useCallback(
    (academySlug: string, patch: Partial<Omit<TourItem, 'academySlug'>>) => {
      const current = stateRef.current;
      const existing = current.items.find((entry) => entry.academySlug === academySlug);
      if (!existing) return;
      const merged: TourItem = {
        ...existing,
        ...patch,
        academySlug: existing.academySlug,
      };
      const next = upsertTourItem(current, merged);
      if (next === current) return;
      commit(next);
    },
    [commit],
  );

  const removeItem = useCallback(
    (academySlug: string) => {
      const current = stateRef.current;
      const next = removeTourItem(current, academySlug);
      if (next === current) return;
      commit(next);
    },
    [commit],
  );

  const replaceAll = useCallback(
    (items: TourItem[]) => {
      let next: TourState = {
        version: 1,
        updatedAt: new Date().toISOString(),
        items: [],
      };
      for (const item of items) {
        if (next.items.length >= MAX_TOUR_ITEMS) break;
        next = upsertTourItem(next, item);
      }
      commit(next);
    },
    [commit],
  );

  const clearAll = useCallback(() => {
    commit({
      version: 1,
      updatedAt: new Date().toISOString(),
      items: [],
    });
  }, [commit]);

  const hasSlug = useCallback(
    (academySlug: string): boolean =>
      state.items.some((entry) => entry.academySlug === academySlug),
    [state.items],
  );

  return {
    state,
    ready,
    storageWarning,
    addOrUpdate,
    patchItem,
    removeItem,
    replaceAll,
    clearAll,
    hasSlug,
  };
}
