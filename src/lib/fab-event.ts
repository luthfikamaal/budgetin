"use client";

const EVENT_NAME = "budgetin:open-create-transaction";

type Detail = {
  source?: string;
};

export function openCreateTransactionModal(detail?: Detail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<Detail>(EVENT_NAME, { detail }));
}

export function onOpenCreateTransactionModal(
  handler: (detail?: Detail) => void,
) {
  if (typeof window === "undefined") return () => {};

  const listener = (e: Event) => {
    const ce = e as CustomEvent<Detail>;
    handler(ce.detail);
  };

  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
