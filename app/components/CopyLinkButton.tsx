'use client';

import { useState } from 'react';

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access was refused, so the label stays as it is.
    }
  };
  return (
    <button
      onClick={copy}
      className="px-4 py-2.5 text-base text-text-secondary hover:text-text bg-bg-secondary hover:bg-border rounded-lg transition-colors"
    >
      <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
    </button>
  );
}
