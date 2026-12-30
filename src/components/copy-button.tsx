"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  };

  const Icon = copied ? Check : Copy;
  return (
    <button type="button" onClick={copy} className={cn("copy", className)} aria-label={copied ? "Copied" : "Copy"}>
      <Icon className={cn("size-4", copied && "text-success")} strokeWidth={1.75} aria-hidden />
      {copied ? <span className="text-xs">Copied</span> : null}
    </button>
  );
}
