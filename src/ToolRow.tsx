import React from 'react';
import { CommandExpandableCard } from './CommandExpandableCard';
import { Chevron, EXT_BADGES, type SubFileItem, type TreeNode } from './treeHelpers';

function CacheBadge({ mode, cachedRange }: { mode?: string; cachedRange?: string }) {
  if (!mode || mode === 'fresh') return null;
  const isDelta = mode === 'delta';
  return (
    <span
      title={isDelta && cachedRange ? `DB SHA-256 cached ${cachedRange}; fetched extra lines only` : 'Served from DB SHA-256 cache'}
      style={{
        fontSize: 9.5,
        padding: '0px 5px',
        borderRadius: 4,
        border: isDelta ? '1px solid rgba(56,189,248,0.35)' : '1px solid rgba(16,185,129,0.35)',
        backgroundColor: isDelta ? 'rgba(56,189,248,0.1)' : 'rgba(16,185,129,0.1)',
        color: isDelta ? '#7dd3fc' : '#6ee7b7',
      }}
      className="shrink-0 font-mono"
    >
      {isDelta ? '+extra' : 'cached'}
    </span>
  );
}

export function ToolRow({
  node,
  active,
  workspacePath,
  executePluginCommand,
}: {
  node: TreeNode;
  active: boolean;
  workspacePath?: string;
  executePluginCommand?: (id: string, ...args: unknown[]) => Promise<unknown>;
  onSelectNode?: (id: string) => void;
}) {
  const openViewer = (ev?: React.MouseEvent, showDiff = false, override?: Partial<TreeNode>): void => {
    if (ev) ev.stopPropagation();
    if (!executePluginCommand) return;
    void executePluginCommand('agent-activity.openNode', {
      ...node,
      ...(override || {}),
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

  // Grouped multi-file analysis (`read_files`): expandable sub-tree listing every analyzed file + `#Line from-to`
  if (Array.isArray(node.subFiles) && node.subFiles.length > 1) {
    const cachedCount = node.subFiles.filter((f) => f.cached || (f.cacheMode && f.cacheMode !== 'fresh')).length;
    return (
      <details open className={`ostro-subfiles ${colorClass}`}>
        <summary className="inline-flex w-fit cursor-pointer list-none items-center gap-1.5 leading-relaxed select-none hover:text-slate-200">
          <span className={`shrink-0 ${active ? 'ostro-text-highlighter' : ''}`}>{node.verb || 'Analyzed'}</span>
          <span className={`font-medium ${active ? 'ostro-text-highlighter' : 'text-slate-200'}`}>
            {node.target || `${node.subFiles.length} files`}
          </span>
          {cachedCount > 0 && (
            <span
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
              {cachedCount}/{node.subFiles.length} cached
            </span>
          )}
          <Chevron />
        </summary>
        <div
          style={{
            marginTop: 3,
            marginLeft: 14,
            paddingLeft: 10,
            borderLeft: '1px solid rgba(148,163,184,0.16)',
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          {node.subFiles.map((sf: SubFileItem, idx: number) => {
            const sfBadge = sf.ext ? EXT_BADGES[sf.ext] : undefined;
            const sfOk = sf.ok !== false;
            const sfContent = (
              <>
                {sfBadge && <span className={`shrink-0 font-mono text-[10px] font-bold ${sfBadge.cls}`}>{sfBadge.label}</span>}
                <span className={`truncate font-medium ${sfOk ? 'text-slate-200' : 'text-rose-400/80'}`}>
                  {sf.target || sf.relativePath}
                </span>
                {sf.lineRange && (
                  <span className="shrink-0 font-mono text-[10px] text-slate-400">{sf.lineRange}</span>
                )}
                {!sfOk && <span className="shrink-0 font-mono text-[9.5px] text-rose-400/80">(not found)</span>}
                {sfOk && <CacheBadge mode={sf.cacheMode} cachedRange={sf.cachedRange} />}
              </>
            );
            return (
              <div key={`${sf.relativePath}-${idx}`} className="flex items-center gap-1.5 text-[11.5px] leading-relaxed text-slate-400">
                <span className="shrink-0 text-slate-500">Analyzed</span>
                {sfOk && executePluginCommand ? (
                  <button
                    type="button"
                    onClick={(ev) =>
                      openViewer(ev, false, {
                        target: sf.target,
                        fullPath: sf.relativePath,
                        ext: sf.ext,
                        lineRange: sf.lineRange,
                        groupKey: 'analyze',
                      })
                    }
                    title={`Click to view ${sf.relativePath}${sf.lineRange ? ` (${sf.lineRange})` : ''}`}
                    className="inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline"
                  >
                    {sfContent}
                  </button>
                ) : (
                  <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">{sfContent}</span>
                )}
              </div>
            );
          })}
        </div>
      </details>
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
      {node.lineRange && <span className="shrink-0 font-mono text-[10px] text-slate-400">{node.lineRange}</span>}
      <CacheBadge mode={node.cacheMode} cachedRange={node.cachedRange} />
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
