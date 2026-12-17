import React, { useState } from 'react';
import { Chevron, formatDuration, isBusy, type TreeNode } from './treeHelpers';
import { ToolRow } from './ToolRow';

export function ActionGroupBranch({
  group,
  tools,
  busyToolIds,
  workspacePath,
  executePluginCommand,
  onSelectNode,
}: {
  group: TreeNode;
  tools: TreeNode[];
  busyToolIds: Set<string>;
  workspacePath?: string;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onSelectNode?: (id: string) => void;
}) {
  const grpBusy = isBusy(group) || tools.some(isBusy);
  const hasRunningLeaf = tools.some((t) => busyToolIds.has(t.id));

  // No tools yet: the run header already says "Working...", so show only live text (if any)
  if (tools.length === 0) {
    if (group.liveResponse) {
      return <div className="text-[11px] leading-relaxed text-slate-300">{group.liveResponse}</div>;
    }
    return grpBusy ? (
      <div className="text-[11px]">
        <span className="ostro-text-highlighter">Thinking...</span>
      </div>
    ) : null;
  }

  return (
    <details open className="ostro-group">
      <summary className="inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200">
        <span className={grpBusy ? 'ostro-group-label ostro-text-highlighter' : 'text-slate-300'}>
          {group.summary || 'Thinking & planning'}
        </span>
        <Chevron />
      </summary>

      <div
        style={{
          marginTop: 4,
          marginLeft: 14,
          paddingLeft: 10,
          borderLeft: '1px solid rgba(148,163,184,0.16)',
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
        }}
      >
        {tools.map((n) => {
          if (n.nodeType === 'thought') {
            const preview = n.summary.split(/\r?\n/)[0].slice(0, 110);
            const hasMore = n.summary.length > preview.length;
            return (
              <details key={n.id} className="py-0.5 text-[11px] text-slate-400">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1 select-none italic text-slate-500 hover:text-slate-300">
                  <span style={{ color: '#64748b' }}>Thinking</span>
                  <span className="truncate max-w-[380px] text-slate-400/90">· {preview}{hasMore ? '…' : ''}</span>
                  {hasMore && <Chevron />}
                </summary>
                {hasMore && (
                  <div
                    style={{ borderLeft: '2px solid rgba(100,116,139,0.35)', paddingLeft: 8, marginTop: 4 }}
                    className="whitespace-pre-wrap text-[11px] italic leading-relaxed text-slate-400"
                  >
                    {n.summary}
                  </div>
                )}
              </details>
            );
          }
          if (n.nodeType === 'message') {
            return (
              <div
                key={n.id}
                style={{ borderLeft: '2px solid rgba(56,189,248,0.35)', paddingLeft: 8, margin: '4px 0' }}
                className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-slate-300"
              >
                {n.summary}
              </div>
            );
          }
          return (
            <ToolRow
              key={n.id}
              node={n}
              active={busyToolIds.has(n.id)}
              workspacePath={workspacePath}
              executePluginCommand={executePluginCommand}
              onSelectNode={onSelectNode}
            />
          );
        })}
        {group.liveResponse && !hasRunningLeaf && (
          <div className="pt-0.5 text-[11px] leading-relaxed text-slate-300">
            <span className={grpBusy ? 'ostro-text-highlighter' : 'text-slate-300'}>{group.liveResponse}</span>
          </div>
        )}
        {grpBusy && !hasRunningLeaf && !group.liveResponse && (
          <div className="pt-0.5 text-[11px]">
            <span className="ostro-text-highlighter">Thinking...</span>
          </div>
        )}
      </div>
    </details>
  );
}

export function WorkerBranch({
  worker,
  workersByParent,
  groupsByParent,
  toolsByGroup,
  busyToolIds,
  workspacePath,
  executePluginCommand,
  onSelectNode,
}: {
  worker: TreeNode;
  workersByParent: Map<string, TreeNode[]>;
  groupsByParent: Map<string, TreeNode[]>;
  toolsByGroup: Map<string, TreeNode[]>;
  busyToolIds: Set<string>;
  workspacePath?: string;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onSelectNode?: (id: string) => void;
}) {
  const wGroups = groupsByParent.get(worker.id) ?? [];
  const childWorkers = workersByParent.get(worker.id) ?? [];
  const wBusy =
    isBusy(worker) ||
    childWorkers.some(isBusy) ||
    wGroups.some((g) => isBusy(g) || (toolsByGroup.get(g.id) ?? []).some(isBusy));
  const wDuration = formatDuration(worker.startedAt, worker.completedAt || Date.now());

  return (
    <details open className="ostro-worker">
      <summary className="inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200">
        <span
          className={
            wBusy
              ? 'ostro-worker-label ostro-text-highlighter'
              : worker.status === 'error'
                ? 'text-rose-400'
                : worker.status === 'canceled'
                  ? 'text-amber-300/90'
                  : 'text-sky-300/90'
          }
        >
          {worker.summary}
        </span>
        <span className="ml-1.5 text-[10px] text-slate-500">{wDuration}</span>
        {(wGroups.length > 0 || childWorkers.length > 0 || wBusy) && <Chevron />}
      </summary>
      {wGroups.length > 0 && (
        <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }} className="space-y-1">
          {wGroups.map((g) => (
            <ActionGroupBranch
              key={g.id}
              group={g}
              tools={toolsByGroup.get(g.id) ?? []}
              busyToolIds={busyToolIds}
              workspacePath={workspacePath}
              executePluginCommand={executePluginCommand}
              onSelectNode={onSelectNode}
            />
          ))}
        </div>
      )}
      {wGroups.length === 0 && childWorkers.length === 0 && wBusy && (
        <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10 }} className="text-[11px]">
          <span className="ostro-text-highlighter">Thinking...</span>
        </div>
      )}
      {childWorkers.length > 0 && (
        <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }} className="space-y-1.5">
          {childWorkers.map((cw) => (
            <WorkerBranch
              key={cw.id}
              worker={cw}
              workersByParent={workersByParent}
              groupsByParent={groupsByParent}
              toolsByGroup={toolsByGroup}
              busyToolIds={busyToolIds}
              workspacePath={workspacePath}
              executePluginCommand={executePluginCommand}
              onSelectNode={onSelectNode}
            />
          ))}
        </div>
      )}
    </details>
  );
}

