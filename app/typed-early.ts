import { useEffect, useRef } from "react";

/**
 * On a slow phone, people type or paste before the page's script has loaded. The words show in the box, but React never
 * heard about them, so the form would say "Paste a message first". This picks them up. Give the ref to the box.
 */
export function useTypedEarly<T extends HTMLInputElement | HTMLTextAreaElement>(set: (value: string) => void) {
  const box = useRef<T>(null);
  useEffect(() => {
    if (box.current?.value) set(box.current.value);
  }, [set]);
  return box;
}
