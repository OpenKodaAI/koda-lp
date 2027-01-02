"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import "./words.css";

/**
 * A choice made inside a sentence: you press the word you mean. As everywhere in Koda, what is chosen sits
 * in a neutral capsule, and the capsule glides.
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
          {option === value ? (
            <motion.i layoutId={name} className="words-thumb" initial={false} transition={{ type: "spring", stiffness: 520, damping: 42 }} style={{ borderRadius: 999 }} />
          ) : null}
          <span>{word}</span>
        </label>
      ))}
    </span>
  );
}
