import React, { useState } from 'react';
import { formatDuration, formatPromptCwd, isBusy, summarizeCommand, type TreeNode } from './treeHelpers';

export function CommandExpandableCard({
  node,
  active,
  colorClass,
  workspacePath,
  onOpenRight,
}: {
  node: TreeNode;
  active: boolean;
  colorClass: string;
  workspacePath?: string;
  onOpenRight?: (ev?: React.MouseEvent) => void;
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const cmdText = String(node.target || node.summary || '').trim();
  const shortCmd = summarizeCommand(cmdText);
  const promptCwd = formatPromptCwd(node.workspacePath || workspacePath);

  const handleCopy = (ev: React.MouseEvent): void => {
    ev.stopPropagation();
    const text = node.outputPreview ? `${cmdText}\n\n${node.outputPreview}` : cmdText;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };

  return (
    <div className="ostro-cmd">
      <div className={`flex items-center gap-1.5 leading-relaxed ${colorClass}`}>
        <span className={`shrink-0 ${active ? 'ostro-text-highlighter' : ''}`}>{node.verb || 'Ran'}</span>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={open ? 'Collapse command output' : 'Expand command output'}
          className={`inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 text-left font-medium hover:text-white hover:underline ${
            active ? 'ostro-text-highlighter' : 'text-slate-200'
          }`}
        >
          <span className="truncate">{shortCmd}</span>
          {node.cacheMode && node.cacheMode !== 'fresh' && (
            <span
              title="Served from DB SHA-256 directory cache"
              style={{
                fontSize: 9.5,
                padding: '0px 5px',
                borderRadius: 4,
                border: '1px solid rgba(16,185,129,0.35)',
                backgroundColor: 'rgba(16,185,129,0.1)',
                color: '#6ee7b7',
              }}
              className="shrink-0 font-mono"
            >
              cached
            </span>
          )}
          <span className={`ostro-chev shrink-0 text-slate-500 transition-transform ${open ? 'rotate-90' : ''}`}>
            ›
          </span>
        </button>
      </div>
      {open && (
        <div className="mt-1.5 ml-1 overflow-hidden rounded-lg border border-[#2a2c36] bg-[#0b0c10] shadow-inner">
          <div className="flex items-start justify-between gap-2 border-b border-[#22242e] bg-[#14151b] px-3 py-1.5 font-mono text-[11px]">
            <div className="min-w-0 flex-1 break-all leading-relaxed">
              <span className="text-slate-400">{promptCwd} $ </span>
              <span className="text-amber-300">{cmdText}</span>
            </div>
            <div className="mt-0.5 flex shrink-0 items-center gap-1">
              {onOpenRight && (
                <button
                  type="button"
                  onClick={onOpenRight}
                  title="Open terminal in right section"
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-300 hover:bg-[#232530] hover:text-white"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <line x1="15" y1="4" x2="15" y2="20" />
                  </svg>
                  <span>Open</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                title="Copy command and output"
                className="cursor-pointer rounded p-1 text-slate-400 hover:bg-[#232530] hover:text-slate-200"
              >
                {copied ? (
                  <span className="text-[10px] font-sans text-emerald-400">Copied</span>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                    <rect x="9" y="9" width="13" height="13" rx="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>
          </div>
          <pre className="max-h-64 overflow-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap">
            {node.outputPreview || (active ? 'Running command...' : 'No output captured.')}
          </pre>
        </div>
      )}
    </div>
  );
}

