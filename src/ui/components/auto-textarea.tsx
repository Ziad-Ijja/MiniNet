"use client";

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";

/**
 * Textarea that grows with its content (no manual resize handle) up to
 * `maxHeight` pixels, after which it scrolls.
 */
export function AutoTextarea({
  maxHeight = 240,
  className = "",
  value,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { maxHeight?: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    const next = Math.min(element.scrollHeight + 2, maxHeight);
    element.style.height = `${next}px`;
    element.style.overflowY =
      element.scrollHeight + 2 > maxHeight ? "auto" : "hidden";
  }, [value, maxHeight]);
  return (
    <textarea
      ref={ref}
      value={value}
      {...props}
      className={`resize-none ${className}`}
    />
  );
}
