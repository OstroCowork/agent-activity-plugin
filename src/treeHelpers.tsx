import React, { useEffect, useState } from 'react';

export interface SubFileItem {
  relativePath: string;
  target: string;
  ext?: string;
  lineRange?: string;
  cached?: boolean;
  cacheMode?: string;
  cachedRange?: string;
  ok?: boolean;
}

export interface TreeNode {
  id: string;
  parentId: string | null;
  nodeType?: 'stage' | 'worker' | 'group' | 'tool' | 'interim' | 'thought' | 'message';
  stageId?: string;
  loopIndex?: number;
  groupKey?: string;
  role?: string;
  phase: string;
  status: string;
  summary: string;
  liveResponse?: string;
  outputPreview?: string;
  verb?: string;
  target?: string;
  fullPath?: string;
  workspacePath?: string;
  ext?: string;
  lineRange?: string;
  cacheMode?: string;
  cachedRange?: string;
  subFiles?: SubFileItem[];
  added?: number;
  removed?: number;
  startedAt: number;
  completedAt?: number;
}

export const EXT_BADGES: Record<string, { label: string; cls: string }> = {
  ts: { label: 'TS', cls: 'text-sky-400' },
  tsx: { label: '⚛', cls: 'text-sky-400' },
  js: { label: 'JS', cls: 'text-amber-300' },
  jsx: { label: '⚛', cls: 'text-amber-300' },
  mjs: { label: 'JS', cls: 'text-amber-300' },
  cjs: { label: 'JS', cls: 'text-amber-300' },
  html: { label: '<>', cls: 'text-amber-200' },
  sql: { label: 'SQL', cls: 'text-emerald-300' },
  json: { label: '{}', cls: 'text-amber-200' },
  md: { label: 'M', cls: 'text-slate-300' },
  css: { label: '#', cls: 'text-sky-300' },
  db: { label: 'DB', cls: 'text-emerald-300' },
  sh: { label: '>_', cls: 'text-purple-300' },
  skill: { label: 'SK', cls: 'text-fuchsia-300' },
  web: { label: '🌐', cls: 'text-sky-300' },
  plugin: { label: '⚡', cls: 'text-sky-300' },
  tracker: { label: 'WI', cls: 'text-sky-300' },
};

const SHIMMER_STYLE_ID = 'ostro-plugin-shimmer-style';
const SHIMMER_CSS =
  '.ostro-chev{display:inline-block;transition:transform .15s ease}details[open]>summary .ostro-chev{transform:rotate(90deg)}' +
  'details.ostro-tree summary::-webkit-details-marker,details.ostro-tree summary::marker,details.ostro-cmd summary::-webkit-details-marker,details.ostro-cmd summary::marker,details.ostro-subfiles summary::-webkit-details-marker,details.ostro-subfiles summary::marker{display:none;content:""}' +
  '@keyframes ostroTextHighlight{0%{background-position:200% 0}100%{background-position:-200% 0}}' +
  '.ostro-text-highlighter{display:inline-block;background:linear-gradient(90deg,#64748b 0%,#bae6fd 50%,#64748b 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:ostroTextHighlight 3.6s ease-in-out infinite;font-weight:500}' +
  'details.ostro-stage[open]>summary .ostro-stage-label,details.ostro-worker[open]>summary .ostro-worker-label,details.ostro-group[open]>summary .ostro-group-label{background:none!important;-webkit-background-clip:initial!important;background-clip:initial!important;-webkit-text-fill-color:#94a3b8!important;color:#94a3b8!important;animation:none!important;font-weight:400}';

export function ensureShimmerStyle(): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById(SHIMMER_STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = SHIMMER_STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== SHIMMER_CSS) {
    el.textContent = SHIMMER_CSS;
  }
}

/** Updates a wall-clock timestamp strictly once every 1000ms while active. */
export function useSecondClock(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

export function Chevron() {
  return <span className="ostro-chev ml-1 text-slate-500">›</span>;
}

export const isBusy = (n: TreeNode): boolean =>
  n.status !== 'completed' &&
  n.status !== 'error' &&
  n.status !== 'idle' &&
  n.status !== 'canceled' &&
  n.status !== 'skipped';

export function formatDuration(startMs: number, endMs: number, isRunning = false): string {
  const elapsedSec = Math.max(0, Math.floor((endMs - startMs) / 1000));
  const sec = isRunning ? elapsedSec : Math.max(1, elapsedSec);
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

export function formatPromptCwd(wsPath?: string): string {
  const clean = (wsPath || '').trim();
  if (!clean) return '~';
  const parts = clean.split(/[\\/]/).filter(Boolean);
  if (parts.length <= 2) return clean;
  return `~/.../${parts[parts.length - 1]}`;
}

export function summarizeCommand(rawCmd: string): string {
  let s = String(rawCmd || '').split(/\r?\n/)[0].trim();
  if (!s) return 'command';
  for (let i = 0; i < 4; i++) {
    const stripped = s
      .replace(/^(?:export|unset)\s+[^&;]+?\s*(?:&&|;)\s*/i, '')
      .replace(/^cd\s+(?:"[^"]*"|'[^']*'|[^&;]+?)\s*(?:&&|;)\s*/i, '')
      .trim();
    if (stripped === s || !stripped) break;
    s = stripped;
  }
  s = s.replace(/(?:"(\/(?:[^"\\]|\\.)+)"|'(\/(?:[^'\\]|\\.)+)'|(\/(?:[^\n&;|"'`]+\/)+[^\s&;|"'`]+))/g, (_m, qd, qs, bare) => {
    const p = qd || qs || bare || '';
    const segs = p.split('/').filter(Boolean);
    if (segs.length <= 2) return qd ? `"${p}"` : qs ? `'${p}'` : p;
    return `.../${segs[segs.length - 1]}`;
  });
  s = s.replace(/\s+/g, ' ').trim();
  return s.length > 52 ? `${s.slice(0, 50)}…` : s;
}

