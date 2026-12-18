import React, { useEffect, useState } from 'react';
import { ActionGroupBranch, WorkerBranch } from './src/ActivityBranches';
import { Chevron, ensureShimmerStyle, formatDuration, isBusy, useSecondClock, type TreeNode } from './src/treeHelpers';

export const slot = 'chat.tree';

export default function AgentActivityTree({
  nodes: directNodes,
  slotPayload,
  workspacePath,
  executePluginCommand,
  onSelectNode,
}: {
  nodes?: TreeNode[];
  slotPayload?: { nodes?: TreeNode[]; hasStages?: boolean };
  workspacePath?: string;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onSelectNode?: (id: string) => void;
}) {
  const nodes = Array.isArray(slotPayload?.nodes)
    ? slotPayload.nodes
    : Array.isArray(directNodes)
      ? directNodes
      : [];
  const [treeOpen, setTreeOpen] = useState<boolean>(
    () => nodes.some(isBusy) || nodes.some((n) => n.nodeType === 'tool' && !n.stageId)
  );
  useEffect(() => {
    ensureShimmerStyle();
  }, []);
  ensureShimmerStyle();
  const clockNow = useSecondClock(nodes.some(isBusy));
  if (!nodes.length) return null;

  const stages = nodes.filter((n) => !n.parentId && n.nodeType === 'stage');
  const rootGroupsAndInterims = nodes.filter(
    (n) => !n.parentId && (n.nodeType === 'group' || n.nodeType === 'interim')
  );
  const workersByParent = new Map<string, TreeNode[]>();
  const groupsByParent = new Map<string, TreeNode[]>();
  const toolsByGroup = new Map<string, TreeNode[]>();

  for (const n of nodes) {
    if (!n.parentId) continue;
    if (n.nodeType === 'worker') {
      const list = workersByParent.get(n.parentId) ?? [];
      list.push(n);
      workersByParent.set(n.parentId, list);
    } else if (n.nodeType === 'group') {
      const list = groupsByParent.get(n.parentId) ?? [];
      list.push(n);
      groupsByParent.set(n.parentId, list);
    } else if (n.nodeType === 'tool' || n.nodeType === 'thought' || n.nodeType === 'message') {
      const list = toolsByGroup.get(n.parentId) ?? [];
      list.push(n);
      toolsByGroup.set(n.parentId, list);
    }
  }

  const busyToolIds = new Set(nodes.filter((n) => n.nodeType === 'tool' && isBusy(n)).map((n) => n.id));

  // MODE A: Plain / No-Stage Antigravity Tree (Worked for 30s > Action Group > Tools, with inline interim responses)
  if (stages.length === 0) {
    return (
      <div className="space-y-2 py-1 text-[12px] text-slate-400">
        {rootGroupsAndInterims.map((item) => {
          if (item.nodeType === 'interim') {
            return (
              <div key={item.id} className="py-0.5 text-[12px] leading-relaxed text-slate-200">
                {item.summary}
              </div>
            );
          }
          const tools = toolsByGroup.get(item.id) ?? [];
          const grpRunning = isBusy(item) || tools.some(isBusy);
          // Completed run with no sub-tree (e.g. plain chat reply): hide the parent entirely
          if (!grpRunning && tools.length === 0) return null;
          const grpCanceled = !grpRunning && (item.status === 'canceled' || tools.some((t) => t.status === 'canceled'));
          const minS = tools.reduce((acc, t) => Math.min(acc, t.startedAt || acc), item.startedAt || Date.now());
          const maxE = tools.reduce((acc, t) => Math.max(acc, t.completedAt || Date.now()), item.completedAt || minS);
          const dur = formatDuration(minS, grpRunning ? clockNow : maxE, grpRunning);

          return (
            <details
              key={item.id}
              open={treeOpen}
              onToggle={(e) => setTreeOpen((e.currentTarget as HTMLDetailsElement).open)}
              className="ostro-tree"
            >
              <summary className="inline-flex w-fit cursor-pointer list-none items-center select-none">
                <span
                  className={
                    grpRunning
                      ? 'ostro-parent-label ostro-text-highlighter'
                      : grpCanceled
                        ? 'text-amber-300'
                        : 'text-slate-400'
                  }
                >
                  {grpRunning
                    ? `Working... ${dur}`
                    : grpCanceled
                      ? `Stopped (${dur}) · Canceled`
                      : `Worked for ${dur}`}
                </span>
                {(tools.length > 0 || grpRunning) && <Chevron />}
              </summary>
              <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }}>
                <ActionGroupBranch
                  group={item}
                  tools={tools}
                  busyToolIds={busyToolIds}
                  workspacePath={workspacePath}
                  executePluginCommand={executePluginCommand}
                  onSelectNode={onSelectNode}
                />
              </div>
            </details>
          );
        })}
      </div>
    );
  }

  // MODE B: SDLC / Multi-Stage Orchestrator Tree (Worked for 30s > {Stage Name} {timing} > Action Group > Tools)
  const running = nodes.some(isBusy);
  const canceled = !running && nodes.some((n) => n.status === 'canceled');
  const minStart = nodes.reduce((acc, n) => Math.min(acc, n.startedAt || acc), Date.now());
  const maxEnd = nodes.reduce((acc, n) => Math.max(acc, n.completedAt || Date.now()), minStart);
  const durationText = formatDuration(minStart, running ? clockNow : maxEnd, running);

  return (
    <details
      open={treeOpen}
      onToggle={(e) => setTreeOpen((e.currentTarget as HTMLDetailsElement).open)}
      className="ostro-tree py-1 text-[12px] text-slate-400"
    >
      <summary className="inline-flex w-fit cursor-pointer list-none items-center select-none">
        <span
          className={
            running
              ? 'ostro-parent-label ostro-text-highlighter'
              : canceled
                ? 'text-amber-300'
                : 'text-slate-400'
          }
        >
          {running
            ? `Working... ${durationText}`
            : canceled
              ? `Stopped (${durationText}) · Canceled`
              : `Worked for ${durationText}`}
        </span>
        <Chevron />
      </summary>

      {stages.map((stage) => {
        const workers = workersByParent.get(stage.id) ?? [];
        const directGroups = groupsByParent.get(stage.id) ?? [];
        const stageBusy =
          isBusy(stage) ||
          workers.some(isBusy) ||
          directGroups.some((g) => isBusy(g) || (toolsByGroup.get(g.id) ?? []).some(isBusy));
        const isSkipped = !stageBusy && directGroups.length === 0 && workers.length === 0 && stage.status === 'skipped';
        if (isSkipped) {
          return (
            <div
              key={stage.id}
              className="ostro-stage flex items-center gap-2 text-[11.5px]"
              style={{ marginTop: 5, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.12)' }}
            >
              <span className="text-slate-500">{stage.summary}</span>
              <span
                style={{
                  fontSize: 9.5,
                  padding: '0px 6px',
                  borderRadius: 4,
                  border: '1px solid rgba(148,163,184,0.2)',
                  backgroundColor: 'rgba(148,163,184,0.06)',
                  color: '#64748b',
                }}
                className="font-mono"
              >
                skipped
              </span>
            </div>
          );
        }
        const stageEnd = stageBusy ? clockNow : stage.completedAt || stage.startedAt;
        const stageDur = formatDuration(stage.startedAt, stageEnd, stageBusy);

        return (
          <details key={stage.id} open className="ostro-stage" style={{ marginTop: 6, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }}>
            <summary className="inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200">
              <span className={stageBusy ? 'ostro-stage-label ostro-text-highlighter' : 'text-slate-200 font-medium'}>
                {stage.summary}
              </span>
              <span className="ml-2 font-mono text-[11px] text-slate-500">{stageDur}</span>
              {(directGroups.length > 0 || workers.length > 0 || stageBusy) && <Chevron />}
            </summary>

            {directGroups.length > 0 && (
              <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }} className="space-y-1">
                {directGroups.map((g) => (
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

            {workers.length > 0 && (
              <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: '1px solid rgba(148,163,184,0.16)' }} className="space-y-1.5">
                {workers.map((w) => (
                  <WorkerBranch
                    key={w.id}
                    worker={w}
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

            {directGroups.length === 0 && workers.length === 0 && (
              <div style={{ marginTop: 4, marginLeft: 14, paddingLeft: 10 }} className="text-[11px] text-slate-500">
                {stageBusy ? <span className="ostro-text-highlighter">Thinking...</span> : stage.status}
              </div>
            )}
          </details>
        );
      })}
    </details>
  );
}
