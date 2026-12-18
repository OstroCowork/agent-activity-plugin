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

  // No tools yet: show short active loop summary ONLY while running (removed immediately once stopped)
  if (tools.length === 0) {
    if (!grpBusy) return null;
    if (group.liveResponse) {
      return (
        <div className="truncate max-w-[520px] text-[11px] leading-relaxed text-slate-300">
          <span className="ostro-text-highlighter">{group.liveResponse}</span>
        </div>
      );
    }
    return (
      <div className="text-[11px]">
        <span className="ostro-text-highlighter">Thinking...</span>
      </div>
    );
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
          if (n.nodeType === 'thought' || n.nodeType === 'message') {
            return null;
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
        {grpBusy && group.liveResponse && !hasRunningLeaf && (
          <div className="truncate max-w-[520px] pt-0.5 text-[11px] leading-relaxed text-slate-300">
            <span className="ostro-text-highlighter">{group.liveResponse}</span>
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

