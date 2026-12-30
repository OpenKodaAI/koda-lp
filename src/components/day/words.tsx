"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";
import "./words.css";

/**
 * A choice made inside a sentence. The page has no switches or pills: you press the word you mean, and it
 * is inked and underlined.
 */
export function Words<T extends string>({
  label,
  options,
  value,
  onChange,
  className,
  data,
}: {
  label: string;
  options: readonly (readonly [value: T, word: string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** Name of a data attribute that carries each value, for scripts. */
  data?: string;
}) {
  const name = useId();
  return (
    <span role="radiogroup" aria-label={label} className={cn("words", className)}>
      {options.map(([option, word]) => (
        <label key={option} data-on={option === value} {...(data ? { [`data-${data}`]: option } : {})}>
          <input type="radio" name={name} checked={option === value} onChange={() => onChange(option)} />
          <span>{word}</span>
        </label>
      ))}
    </span>
  );
}
