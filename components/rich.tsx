import { Fragment, type ReactNode } from 'react';

// Puts a link (or any element) inside a translated sentence: "… please {link}." with {link: <a>…</a>}.
export function Rich({ text, parts }: { text: string; parts: Record<string, ReactNode> }) {
  return <>{text.split(/(\{\w+\})/g).map((chunk, i) => { const m = chunk.match(/^\{(\w+)\}$/); return <Fragment key={i}>{m && m[1] in parts ? parts[m[1]] : chunk}</Fragment>; })}</>;
}
