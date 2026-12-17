'use strict';

const { extractOutputPreview } = require('./AgentTreeStore');

function hydrateConversationHistory(store, payload, emitTreeSlot) {
  store.recordEvent('conversation.history.loaded');
  const activities = Array.isArray(payload?.activities) ? payload.activities : [];
  const fileActivities = Array.isArray(payload?.fileActivities) ? payload.fileActivities : [];
  const filesByAct = new Map();
  for (const f of fileActivities) {
    if (f.activity_id) filesByAct.set(String(f.activity_id), f);
  }

  const byMsg = new Map();
  for (const a of activities) {
    if (a.activity_type !== 'stage' && a.activity_type !== 'worker' && a.activity_type !== 'tool') continue;
    const mId = String(a.message_id || '');
    if (!mId) continue;
    const bucket = byMsg.get(mId) || { stages: [], workers: [], tools: [] };
    if (a.activity_type === 'stage') bucket.stages.push(a);
    else if (a.activity_type === 'worker') bucket.workers.push(a);
    else bucket.tools.push(a);
    byMsg.set(mId, bucket);
  }

  for (const [mId, bucket] of byMsg.entries()) {
    const liveRun = store.runs.get(mId);
    if (liveRun && liveRun.nodes.some((n) => n.status === 'thinking' || n.status === 'executing')) {
      emitTreeSlot(liveRun);
      continue;
    }
    const hasStages = bucket.stages.length > 0;
    const run = {
      key: mId,
      taskId: String(payload.conversationId || ''),
      messageId: mId,
      stages: [],
      hasStages,
      loopIndex: 0,
      nodes: [],
    };

    for (const s of bucket.stages) {
      const rawId = String(s.id || '');
      const shortId = rawId.startsWith(`${mId}::`) ? rawId.slice(mId.length + 2) : rawId;
      run.stages.push({ id: shortId, name: String(s.action || s.target || 'Stage') });
      store.upsertNode(run, {
        id: shortId,
        parentId: null,
        nodeType: 'stage',
        taskId: run.taskId,
        phase: String(s.phase || 'coding'),
        status: String(s.status || 'completed'),
        summary: String(s.action || s.target || 'Stage'),
        startedAt: Number(s.created_at || Date.now()),
        completedAt: Number(s.completed_at || s.created_at || Date.now()),
      });
    }

    const workerIdByLane = new Map();
    for (const w of bucket.workers) {
      const rawParent = String(w.parent_id || run.stages[0]?.id || 'stage-default');
      let metaArgs = {};
      try { metaArgs = w.arguments_json ? JSON.parse(String(w.arguments_json)) : {}; } catch { metaArgs = {}; }
      const laneId = String(w.target || 'w1');
      let stageId = String(metaArgs.stageId || rawParent || run.stages[0]?.id || 'stage-default');
      let parentNodeId = stageId;
      if (rawParent.startsWith('worker::')) {
        const pLane = rawParent.slice('worker::'.length);
        const pRef = workerIdByLane.get(pLane);
        stageId = pRef?.stageId || stageId;
        parentNodeId = pRef?.workerId || `${stageId}::worker::${pLane}`;
      }
      const workerId = `${stageId}::worker::${laneId}`;
      workerIdByLane.set(laneId, { workerId, stageId });
      store.upsertNode(run, {
        id: workerId,
        parentId: parentNodeId,
        stageId,
        nodeType: 'worker',
        taskId: run.taskId,
        phase: String(w.phase || 'coding'),
        status: String(w.status || 'completed'),
        summary: String(w.agent_name || w.action || laneId),
        startedAt: Number(w.created_at || Date.now()),
        completedAt: Number(w.completed_at || w.created_at || Date.now()),
      });
    }

    for (const t of bucket.tools) {
      const rawId = String(t.id || '');
      const shortId = rawId.startsWith(`${mId}::`) ? rawId.slice(mId.length + 2) : rawId;
      const toolName = String(t.tool_name || t.action || 'tool');
      const meta = store.describeTool(toolName, String(t.arguments_json || '{}'), false);
      let stageId;
      let containerId = null;
      if (hasStages) {
        const parentRaw = t.parent_id ? String(t.parent_id) : '';
        if (parentRaw.startsWith('worker::')) {
          const laneId = parentRaw.slice('worker::'.length);
          const ref = workerIdByLane.get(laneId);
          stageId = ref?.stageId || run.stages[0]?.id || 'stage-default';
          containerId = ref?.workerId || store.ensureWorkerNode(run, stageId, laneId, String(t.agent_name || laneId), 'write');
        } else {
          const stageIdx = store.resolveStageIdx(run.stages, toolName, meta.phase, parentRaw || undefined);
          stageId = run.stages[stageIdx]?.id || run.stages[0]?.id || 'stage-default';
          containerId = stageId;
        }
      }
      const groupId = store.ensureActionGroup(run, containerId, meta.phase);
      const fileRec = filesByAct.get(rawId);
      let histEditTarget;
      let histEditReplacement;
      if (toolName === 'edit_file' || toolName === 'write_file') {
        try {
          const histArgs = JSON.parse(String(t.arguments_json || '{}'));
          histEditReplacement = String(histArgs.replacement ?? histArgs.content ?? '').slice(0, 12000);
          histEditTarget = histArgs.target ? String(histArgs.target).slice(0, 12000) : '';
        } catch { /* ignore */ }
      }
      const outputPreview = extractOutputPreview(toolName, String(t.content || ''));
      store.upsertNode(run, {
        id: shortId,
        parentId: groupId,
        stageId,
        nodeType: 'tool',
        groupKey: meta.groupKey,
        taskId: run.taskId,
        phase: String(t.phase || meta.phase),
        status: String(t.status || 'completed'),
        summary: meta.summary,
        verb: meta.verb,
        target: meta.target,
        fullPath: meta.fullPath,
        workspacePath: String(payload.workspacePath || ''),
        ext: fileRec?.ext ? String(fileRec.ext) : meta.ext,
        lineRange: fileRec?.line_range ? String(fileRec.line_range) : meta.lineRange,
        ...(typeof fileRec?.lines_added === 'number' && (toolName === 'edit_file' || toolName === 'write_file') ? { added: fileRec.lines_added } : {}),
        ...(typeof fileRec?.lines_removed === 'number' && (toolName === 'edit_file' || toolName === 'write_file') ? { removed: fileRec.lines_removed } : {}),
        ...(histEditTarget ? { editTarget: histEditTarget } : {}),
        ...(histEditReplacement ? { editReplacement: histEditReplacement } : {}),
        ...(fileRec?.diff_text ? { diffText: String(fileRec.diff_text) } : {}),
        ...(outputPreview ? { outputPreview } : {}),
        startedAt: Number(t.created_at || Date.now()),
        completedAt: Number(t.completed_at || t.created_at || Date.now()),
      });
    }
    store.runs.set(mId, run);
    emitTreeSlot(run);
  }
}

module.exports = { hydrateConversationHistory };
