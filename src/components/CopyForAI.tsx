import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { copyText } from "../lib/curl";

/** Copies a Markdown write-up to the clipboard, ready to paste into an AI chat. */
export function CopyForAI({ text, disabled, className = "btn-secondary" }: { text: () => string; disabled?: boolean; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (!(await copyText(text()))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };
  return (
    <button
      onClick={copy}
      disabled={disabled}
      title="Copy as Markdown, with secrets redacted, to paste into an AI chat"
      className={`${className} disabled:opacity-30 disabled:cursor-not-allowed`}
    >
      {copied ? <Check size={13} className="text-success" /> : <Sparkles size={13} className="text-accent" />}
      {copied ? "Copied" : "Copy for AI"}
    </button>
  );
}
