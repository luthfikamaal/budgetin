"use client";

import * as React from "react";

type SetStateAction<T> = T | ((prev: T) => T);

const LOCAL_STORAGE_SYNC_EVENT = "budgetin:local-storage-sync";

type LocalStorageSyncDetail = {
  key: string;
  newValue: string | null;
  sourceId: string;
};

type Options<T> = {
  serialize?: (value: T) => string;
  deserialize?: (raw: string) => T;
};

export function useLocalStorageState<T>(
  key: string,
  initialValue: T | (() => T),
  options?: Options<T>,
) {
  const serialize = React.useMemo(
    () => options?.serialize ?? ((value: T) => JSON.stringify(value)),
    [options?.serialize],
  );
  const deserialize = React.useMemo(
    () => options?.deserialize ?? ((raw: string) => JSON.parse(raw) as T),
    [options?.deserialize],
  );

  const getInitial = React.useCallback((): T => {
    const fallback =
      typeof initialValue === "function"
        ? (initialValue as () => T)()
        : initialValue;

    if (typeof window === "undefined") return fallback;

    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return deserialize(raw);
    } catch {
      return fallback;
    }
  }, [deserialize, initialValue, key]);

  const [state, setState] = React.useState<T>(getInitial);

  const sourceIdRef = React.useRef<string>("");

  React.useEffect(() => {
    if (sourceIdRef.current) return;
    try {
      // Generate once per hook instance (in an effect to satisfy hook purity rules).
      const cryptoAny = crypto as unknown as { randomUUID?: () => string };
      sourceIdRef.current = cryptoAny?.randomUUID?.() ?? `${key}-${Date.now()}`;
    } catch {
      sourceIdRef.current = `${key}-fallback`;
    }
  }, [key]);

  const broadcast = React.useCallback(
    (newValue: string | null) => {
      try {
        window.dispatchEvent(
          new CustomEvent<LocalStorageSyncDetail>(LOCAL_STORAGE_SYNC_EVENT, {
            detail: { key, newValue, sourceId: sourceIdRef.current },
          }),
        );
      } catch {
        // ignore
      }
    },
    [key],
  );

  // Ensure a single persisted initial value exists when missing.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw != null) return;

      const initial = getInitial();
      const serialized = serialize(initial);
      window.localStorage.setItem(key, serialized);
      broadcast(serialized);
    } catch {
      // ignore quota/security errors
    }
  }, [broadcast, getInitial, key, serialize]);

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.storageArea !== window.localStorage) return;
      if (e.key !== key) return;

      setState(() => {
        if (e.newValue == null) return getInitial();
        try {
          return deserialize(e.newValue);
        } catch {
          return getInitial();
        }
      });
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [deserialize, getInitial, key]);

  React.useEffect(() => {
    const onLocalSync = (e: Event) => {
      const ce = e as CustomEvent<LocalStorageSyncDetail>;
      if (!ce.detail) return;
      if (ce.detail.key !== key) return;
      if (ce.detail.sourceId === sourceIdRef.current) return;

      setState(() => {
        if (ce.detail.newValue == null) return getInitial();
        try {
          return deserialize(ce.detail.newValue);
        } catch {
          return getInitial();
        }
      });
    };

    window.addEventListener(LOCAL_STORAGE_SYNC_EVENT, onLocalSync);
    return () =>
      window.removeEventListener(LOCAL_STORAGE_SYNC_EVENT, onLocalSync);
  }, [deserialize, getInitial, key]);

  const setValue = React.useCallback(
    (action: SetStateAction<T>) => {
      setState((prev) => {
        const next =
          typeof action === "function" ? (action as (p: T) => T)(prev) : action;

        try {
          const serialized = serialize(next);
          window.localStorage.setItem(key, serialized);
          broadcast(serialized);
        } catch {
          // ignore quota/security errors
        }

        return next;
      });
    },
    [broadcast, key, serialize],
  );

  return [state, setValue] as const;
}
