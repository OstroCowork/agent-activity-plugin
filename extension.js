'use strict';

const {
  AgentTreeStore,
  extractOutputPreview,
  formatLineRangeTag,
  parseSubFileSpec,
  summarizeShortLoopResponse,
} = require('./src/AgentTreeStore');
const { hydrateConversationHistory } = require('./src/HistoryHydrator');

const store = new AgentTreeStore();
let ctxRef = null;

function emitTreeSlot(run) {
  if (!ctxRef || !run) return;
  store.syncGroupStatuses(run);
  ctxRef.events.emit('plugin.slot.updated', {
    slot: 'chat.tree',
    key: run.key,
    messageId: run.messageId,
    taskId: run.taskId,
    data: { nodes: [...run.nodes], hasStages: run.hasStages },
  });
}

function resolveToolContainer(run, payload, phase, completePrior) {
  let stageId;
  let containerId = null;
  if (run.hasStages) {
    const stageIdx = store.resolveStageIdx(run.stages, payload.toolName, phase, payload.stageId);
    if (completePrior && stageIdx > 0) store.completeStagesUpTo(run, stageIdx - 1);
    stageId = store.ensureStageNode(run, stageIdx >= 0 ? stageIdx : 0, 'executing');
    containerId = payload.laneId
      ? store.ensureWorkerNode(run, stageId, String(payload.laneId), String(payload.agentName || payload.agentId || 'Worker'), 'write')
      : stageId;
  }
  return { stageId, containerId };
}

function activate(context) {
  ctxRef = context;

  context.commands.registerCommand('agent-activity.getTree', (key) => {
    const run = store.runs.get(String(key || 'default'));
    return run ? [...run.nodes] : [];
  });

  context.commands.registerCommand('agent-activity.openNode', async (node) => {
    if (!node || typeof node !== 'object') return { ok: false, error: 'Missing node payload' };
    if (node.groupKey === 'browser') {
      return context.commands.execute('shared-browser.open', {}).catch((err) => ({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    }
    const isCmd = node.groupKey === 'command' || node.verb === 'Ran' || node.verb === 'Ran Script';
    if (isCmd) {
      return context.commands.execute('terminal-viewer.openCommand', {
        workspacePath: node.workspacePath || '',
        command: node.target || node.summary || '',
        outputPreview: node.outputPreview || '',
        status: node.status || 'completed',
      }).catch((err) => ({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    }
    const rel = node.fullPath || node.target || '';
    if (rel) {
      const mode = node.groupKey === 'edit' || node.verb === 'Edited' || node.verb === 'Created'
        ? 'edit'
        : node.groupKey === 'explore'
          ? 'explore'
          : 'analyze';
      const filePayload = {
        workspacePath: node.workspacePath || '',
        relativePath: rel,
        lineRange: node.lineRange || '',
        mode,
        showDiff: Boolean(node.showDiff),
        added: node.added,
        removed: node.removed,
        ...(node.editTarget ? { editTarget: node.editTarget } : {}),
        ...(node.editReplacement ? { editReplacement: node.editReplacement } : {}),
        ...(node.diffText ? { diffText: node.diffText } : {}),
      };
      return context.commands.execute('readonly-editor.openFile', filePayload)
        .catch(() => context.commands.execute('file-viewer.openFile', filePayload))
        .catch((err) => ({ ok: false, error: err instanceof Error ? err.message : String(err) }));
    }
    return { ok: false, error: 'Unsupported node action' };
  });

  context.events.on('ai.loop.started', (p) => {
    store.recordEvent('ai.loop.started');
    emitTreeSlot(store.startRun(p || {}));
  });

  context.events.on('ai.loop.stage.skipped', (p) => {
    store.recordEvent('ai.loop.stage.skipped');
    const run = store.getRun(p);
    if (!run || !p?.stageId) return;
    const now = Date.now();
    const idx = run.stages.findIndex((s) => s.id === p.stageId);
    const stageMeta = idx >= 0 ? run.stages[idx] : { id: String(p.stageId), name: String(p.stageName || p.stageId) };
    store.upsertNode(run, {
      id: stageMeta.id,
      parentId: null,
      nodeType: 'stage',
      taskId: run.taskId,
      phase: store.inferPhase(stageMeta, Math.max(0, idx), Math.max(1, run.stages.length)),
      status: 'skipped',
      summary: stageMeta.name,
      startedAt: now,
      completedAt: now,
    });
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.thinking', (p) => {
    const run = store.getRun(p);
    if (!run || !run.active) return;
    const snippet = summarizeShortLoopResponse(p?.thinkingSnippet);
    if (!snippet) return;
    const targetGroupId = run.activeGroupId || (!run.hasStages ? `plain::loop::${run.loopIndex}` : null);
    const grp = targetGroupId ? run.nodes.find((n) => n.id === targetGroupId) : null;
    if (grp && grp.liveResponse !== snippet) {
      store.upsertNode(run, { ...grp, status: 'executing', liveResponse: snippet });
      emitTreeSlot(run);
    }
  });

  context.events.on('ai.loop.turn', (p) => {
    store.recordEvent('ai.loop.turn');
    const run = store.getRun(p);
    if (!run || !run.active) return;
    const shortSummary = summarizeShortLoopResponse(
      typeof p.interimText === 'string' && p.interimText.trim()
        ? p.interimText
        : typeof p.thinkingText === 'string'
          ? p.thinkingText
          : ''
    );
    if (Number(p.toolCallCount || 0) > 0 && shortSummary) {
      let containerId = null;
      if (run.hasStages) {
        const stageIdx = store.resolveStageIdx(run.stages, '', 'planning', p.stageId);
        const stageId = store.ensureStageNode(run, stageIdx >= 0 ? stageIdx : 0, 'executing');
        containerId = p.laneId
          ? store.ensureWorkerNode(run, stageId, String(p.laneId), String(p.agentName || p.agentId || 'Worker'), 'write')
          : stageId;
      }
      const groupId = store.ensureActionGroup(run, containerId, 'planning');
      const grp = run.nodes.find((n) => n.id === groupId);
      if (grp) {
        store.upsertNode(run, { ...grp, status: 'executing', liveResponse: shortSummary });
      }
    }
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.worker.started', (p) => {
    store.recordEvent('ai.loop.worker.started');
    const run = store.getRun(p);
    if (!run) return;
    const stageIdx = store.resolveStageIdx(run.stages, '', 'coding', p.stageId);
    if (stageIdx > 0) store.completeStagesUpTo(run, stageIdx - 1);
    const stageId = stageIdx >= 0 ? store.ensureStageNode(run, stageIdx, 'executing') : (p.stageId || 'stage-default');
    const parentLaneId = p.parentLaneId ? String(p.parentLaneId) : '';
    const workerId = store.ensureWorkerNode(run, stageId, String(p.laneId || 'w1'), String(p.agentName || p.agentId || 'Worker'), p.mode, parentLaneId);
    store.upsertNode(run, {
      id: workerId,
      parentId: parentLaneId ? `${stageId}::worker::${parentLaneId}` : stageId,
      stageId,
      nodeType: 'worker',
      taskId: run.taskId,
      phase: p.mode === 'read_only' ? 'planning' : 'coding',
      status: 'executing',
      summary: String(p.agentName || p.agentId || 'Worker'),
    });
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.worker.finished', (p) => {
    store.recordEvent('ai.loop.worker.finished');
    const run = store.getRun(p);
    if (!run) return;
    const now = Date.now();
    const stageId = String(p.stageId || run.stages[0]?.id || 'stage-default');
    const workerId = store.ensureWorkerNode(run, stageId, String(p.laneId || 'w1'), String(p.agentName || p.agentId || 'Worker'), 'write');
    const existing = run.nodes.find((n) => n.id === workerId);
    const workerStatus = String(p.status || 'completed');
    store.upsertNode(run, {
      ...(existing || { id: workerId, parentId: stageId, stageId, nodeType: 'worker', taskId: run.taskId, phase: 'coding', summary: String(p.agentName || 'Worker') }),
      status: workerStatus,
      liveResponse: '',
      completedAt: now,
    });
    const workerGroupId = `${workerId}::actions`;
    if (run.activeGroupId === workerGroupId) run.activeGroupId = null;
    run.nodes = run.nodes
      .filter((n) => !(n.parentId === workerGroupId && (n.nodeType === 'thought' || n.nodeType === 'message')))
      .map((n) => (n.id === workerGroupId ? { ...n, status: workerStatus, liveResponse: '', completedAt: now } : n));
    if (workerStatus === 'completed') {
      store.ensureWorkerCachedLeaf(run, workerId, now);
    }
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.tool.started', (p) => {
    store.recordEvent('ai.loop.tool.started');
    const run = store.getRun(p);
    if (!run) return;
    const meta = store.describeTool(p.toolName, p.arguments, Boolean(p.isPluginTool));
    const { stageId, containerId } = resolveToolContainer(run, p, meta.phase, true);
    const groupId = store.ensureActionGroup(run, containerId, meta.phase);
    store.clearLiveResponseOnGroup(run, groupId);
    // Replace any transient loop thinking/message nodes in this group with the concrete action taken
    run.nodes = run.nodes.filter(
      (n) => !(n.parentId === groupId && (n.nodeType === 'thought' || n.nodeType === 'message'))
    );
    store.upsertNode(run, {
      id: `tool-${p.turn}-${p.toolCallId}`,
      parentId: groupId,
      stageId,
      nodeType: 'tool',
      groupKey: meta.groupKey,
      taskId: run.taskId,
      phase: meta.phase,
      status: 'executing',
      summary: meta.summary,
      verb: meta.verb,
      target: meta.target,
      fullPath: meta.fullPath,
      workspacePath: run.workspacePath,
      ext: meta.ext,
      lineRange: meta.lineRange,
      ...(Array.isArray(meta.subFiles) && meta.subFiles.length > 1 ? { subFiles: meta.subFiles } : {}),
    });
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.tool.finished', (p) => {
    store.recordEvent('ai.loop.tool.finished');
    const run = store.getRun(p);
    if (!run) return;
    const meta = store.describeTool(p.toolName, p.arguments, Boolean(p.isPluginTool));
    const { stageId, containerId } = resolveToolContainer(run, p, meta.phase, false);
    const groupId = store.ensureActionGroup(run, containerId, meta.phase);
    let parsed = {};
    try { parsed = JSON.parse(p.rawOutput || '{}'); } catch { /* ignore */ }
    const reported = parsed.result && parsed.result.reported;
    let added; let removed; let editTarget; let editReplacement;
    if (p.toolName === 'edit_file' || p.toolName === 'write_file') {
      try {
        const a = JSON.parse(p.arguments || '{}');
        editReplacement = String(a.replacement ?? a.content ?? '').slice(0, 12000);
        editTarget = a.target ? String(a.target).slice(0, 12000) : '';
        added = String(a.replacement ?? a.content ?? '').split('\n').filter(Boolean).length;
        removed = a.target ? String(a.target).split('\n').filter(Boolean).length : 0;
      } catch { /* ignore */ }
    }
    const outputPreview = extractOutputPreview(p.toolName, p.rawOutput);
    let resolvedRange = parsed.range ? formatLineRangeTag(parsed.range) : meta.lineRange;
    let cacheMode = parsed.cached ? String(parsed.cacheMode || 'hit') : undefined;
    let cachedRange = parsed.cachedRange ? formatLineRangeTag(parsed.cachedRange) : undefined;
    let subFiles = Array.isArray(meta.subFiles) && meta.subFiles.length > 1 ? meta.subFiles : undefined;
    const parsedKey =
      (typeof parsed.key === 'string' && parsed.key.trim()) ||
      (parsed.item && typeof parsed.item.key === 'string' && parsed.item.key.trim()) ||
      (parsed.result && typeof parsed.result.key === 'string' && parsed.result.key.trim()) ||
      (parsed.result && parsed.result.item && typeof parsed.result.item.key === 'string' && parsed.result.item.key.trim()) ||
      '';
    let finalTarget =
      (parsedKey && (p.toolName === 'wi_create' || p.toolName === 'mcp__atlassian_jira__jira_create_issue') ? parsedKey : '') ||
      (typeof parsed.command === 'string' && parsed.command.trim() ? parsed.command.trim() : '') ||
      (reported && reported.target) ||
      meta.target;
    let finalFullPath = meta.fullPath;
    let finalExt = meta.ext;
    let batchStatusOk = p.ok !== false && parsed.ok !== false;

    if (p.toolName === 'read_files' && Array.isArray(parsed.files)) {
      const parsedSub = parsed.files.map(parseSubFileSpec).filter((f) => Boolean(f.relativePath));
      if (parsedSub.length === 1 && parsedSub[0]) {
        const only = parsedSub[0];
        finalTarget = only.target;
        finalFullPath = only.relativePath;
        finalExt = only.ext;
        resolvedRange = only.lineRange || resolvedRange;
        cacheMode = only.cacheMode;
        cachedRange = only.cachedRange;
        subFiles = undefined;
        batchStatusOk = only.ok !== false;
      } else if (parsedSub.length > 1) {
        subFiles = parsedSub;
        finalTarget = `${parsedSub.length} files`;
        batchStatusOk = parsedSub.some((f) => f.ok !== false);
      }
    }

    store.upsertNode(run, {
      id: `tool-${p.turn}-${p.toolCallId}`,
      parentId: groupId,
      stageId,
      nodeType: 'tool',
      groupKey: meta.groupKey,
      taskId: run.taskId,
      phase: meta.phase,
      status: (reported && reported.status) || (batchStatusOk ? 'completed' : 'error'),
      summary: meta.summary,
      verb: (reported && reported.verb) || meta.verb,
      target: finalTarget,
      fullPath: finalFullPath,
      workspacePath: run.workspacePath,
      ext: finalExt,
      lineRange: resolvedRange,
      ...(cacheMode ? { cacheMode } : {}),
      ...(cachedRange ? { cachedRange } : {}),
      ...(subFiles ? { subFiles } : {}),
      ...(typeof added === 'number' ? { added } : {}),
      ...(typeof removed === 'number' ? { removed } : {}),
      ...(editTarget ? { editTarget } : {}),
      ...(editReplacement ? { editReplacement } : {}),
      ...(outputPreview ? { outputPreview } : {}),
    });
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.completed', (p) => {
    store.recordEvent('ai.loop.completed');
    const run = store.getRun(p);
    if (!run) return;
    run.active = false;
    run.activeGroupId = null;
    const now = Date.now();
    run.nodes = run.nodes
      .filter((n) => n.nodeType !== 'thought' && n.nodeType !== 'message')
      .map((n) =>
        n.status === 'thinking' || n.status === 'executing'
          ? { ...n, status: 'completed', liveResponse: '', completedAt: now }
          : n.liveResponse
            ? { ...n, liveResponse: '' }
            : n
      );
    if (run.hasStages) store.completeStagesUpTo(run, run.stages.length - 1);
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.error', (p) => {
    store.recordEvent('ai.loop.error');
    const run = store.getRun(p);
    if (!run) return;
    run.active = false;
    run.activeGroupId = null;
    run.nodes = run.nodes
      .filter((n) => n.nodeType !== 'thought' && n.nodeType !== 'message')
      .map((n) => (n.liveResponse ? { ...n, liveResponse: '' } : n));
    const active = run.nodes.find((n) => !n.parentId && n.status !== 'completed' && n.status !== 'skipped') || run.nodes[0];
    if (active) store.upsertNode(run, { ...active, summary: `${active.summary} (Failed)`, status: 'error', liveResponse: '' });
    emitTreeSlot(run);
  });

  context.events.on('ai.loop.aborted', (p) => {
    store.recordEvent('ai.loop.aborted');
    const run = store.getRun(p);
    if (!run) return;
    run.active = false;
    run.activeGroupId = null;
    const now = Date.now();
    run.nodes = run.nodes
      .filter((n) => n.nodeType !== 'thought' && n.nodeType !== 'message')
      .map((n) =>
        n.status === 'thinking' || n.status === 'executing' || n.status === 'idle'
          ? { ...n, status: 'canceled', liveResponse: '', completedAt: now }
          : n.liveResponse
            ? { ...n, liveResponse: '' }
            : n
      );
    emitTreeSlot(run);
  });

  context.events.on('conversation.history.loaded', (p) => hydrateConversationHistory(store, p, emitTreeSlot));

  context.events.on('conversation.compacted', (p) => {
    store.recordEvent('conversation.compacted');
    const cId = String(p?.conversationId || '');
    for (const [k, r] of store.runs.entries()) {
      if (r.taskId === cId) store.runs.delete(k);
    }
  });

  context.events.on('conversation.deleted', (p) => {
    const cId = String(p?.conversationId || '');
    for (const [k, r] of store.runs.entries()) {
      if (r.taskId === cId) store.runs.delete(k);
    }
  });

  context.events.on('project.deleted', (p) => {
    const ids = new Set(Array.isArray(p?.conversationIds) ? p.conversationIds.map(String) : []);
    for (const [k, r] of store.runs.entries()) {
      if (ids.has(r.taskId)) store.runs.delete(k);
    }
  });
}

function deactivate() {
  ctxRef = null;
}

function getManifest() {
  return {
    id: 'ostro.plugins.agent-activity-plugin',
    name: 'Agent Activity & Tree Tracker',
    version: '1.2.0',
    capabilities: ['activity.tracker', 'chat.tree.slot', 'agent.communicate'],
  };
}

module.exports = { activate, deactivate, getManifest };
