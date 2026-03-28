"use client";

import * as React from "react";

type SetStateAction<T> = T | ((prev: T) => T);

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

  React.useEffect(() => {
    try {
      window.localStorage.setItem(key, serialize(state));
    } catch {
      // ignore quota/security errors
    }
  }, [key, serialize, state]);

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

  const setValue = React.useCallback(
    (action: SetStateAction<T>) => {
      setState((prev) =>
        typeof action === "function" ? (action as (p: T) => T)(prev) : action,
      );
    },
    [setState],
  );

  return [state, setValue] as const;
}
