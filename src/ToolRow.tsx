import React from 'react';
import { CommandExpandableCard } from './CommandExpandableCard';
import { EXT_BADGES, isBusy, type TreeNode } from './treeHelpers';

export function ToolRow({
  node,
  active,
  workspacePath,
  executePluginCommand,
  onSelectNode,
}: {
  node: TreeNode;
  active: boolean;
  workspacePath?: string;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onSelectNode?: (id: string) => void;
}) {
  const openViewer = (ev?: React.MouseEvent, showDiff = false): void => {
    if (ev) ev.stopPropagation();
    if (!executePluginCommand) return;
    void executePluginCommand('agent-activity.openNode', {
      ...node,
      showDiff,
      workspacePath: node.workspacePath || workspacePath || '',
    });
  };
  const badge = node.ext ? EXT_BADGES[node.ext] : undefined;
  const isCommand = node.groupKey === 'command';
  const colorClass =
    node.status === 'error'
      ? 'text-rose-400'
      : node.status === 'canceled'
        ? 'text-amber-300/80'
        : 'text-slate-400';

  if (isCommand) {
    return (
      <CommandExpandableCard
        node={node}
        active={active}
        colorClass={colorClass}
        workspacePath={workspacePath}
        onOpenRight={executePluginCommand ? (ev) => openViewer(ev, false) : undefined}
      />
    );
  }

  const canOpenReadOnly = node.groupKey === 'analyze' || node.groupKey === 'edit' || node.groupKey === 'explore' || node.groupKey === 'browser';
  const hasDiffStats = (typeof node.added === 'number' && node.added > 0) || (typeof node.removed === 'number' && node.removed > 0);

  const fileLabel = (
    <>
      {badge && <span className={`shrink-0 font-mono text-[10px] font-bold ${badge.cls}`}>{badge.label}</span>}
      <span className={`truncate font-medium ${active ? 'ostro-text-highlighter' : 'text-slate-200'}`}>
        {node.target || node.summary}
      </span>
      {node.lineRange && <span className="shrink-0 font-mono text-[10px] text-slate-500">{node.lineRange}</span>}
    </>
  );

  const diffLabel = hasDiffStats ? (
    <>
      {typeof node.added === 'number' && node.added > 0 && (
        <span className="shrink-0 font-mono text-[10px] text-emerald-400">+{node.added}</span>
      )}
      {typeof node.removed === 'number' && node.removed > 0 && (
        <span className="shrink-0 font-mono text-[10px] text-rose-400">-{node.removed}</span>
      )}
    </>
  ) : null;

  return (
    <div className={`flex items-center gap-1.5 leading-relaxed ${colorClass}`}>
      <span className={`shrink-0 ${active ? 'ostro-text-highlighter' : ''}`}>{node.verb || 'Step'}</span>
      {canOpenReadOnly && executePluginCommand ? (
        <>
          <button
            type="button"
            onClick={(ev) => openViewer(ev, false)}
            title="Click to view file"
            className="inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline"
          >
            {fileLabel}
          </button>
          {diffLabel && (
            <button
              type="button"
              data-diff-trigger="true"
              onClick={(ev) => openViewer(ev, true)}
              title="Click to view diff"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] hover:bg-white/10"
            >
              {diffLabel}
            </button>
          )}
        </>
      ) : (
        <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
          {fileLabel}
          {diffLabel}
        </span>
      )}
    </div>
  );
}

