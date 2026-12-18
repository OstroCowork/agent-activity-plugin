'use strict';

const CATEGORY_PHRASES = {
  analyze: 'analyzed',
  explore: 'explored files',
  edit: 'edited files',
  command: 'ran command',
  db: 'queried context',
  skill: 'loaded skills',
  browser: 'used shared browser',
  plugin: 'ran plugin tools',
  actions: 'ran actions',
};

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function formatLineRangeTag(rawRange) {
  if (!rawRange) return undefined;
  const clean = String(rawRange).trim();
  if (!clean) return undefined;
  if (/^#Line\s+/i.test(clean)) return `#Line ${clean.replace(/^#Line\s+/i, '').trim()}`;
  const stripped = clean.replace(/^#L/i, '').replace(/^L/i, '').trim();
  return stripped ? `#Line ${stripped}` : undefined;
}

function parseSubFileSpec(item) {
  const isObj = Boolean(item && typeof item === 'object');
  const rp = String(isObj ? (item.relativePath || item.path || '') : (item || '')).trim();
  const segs = rp.split(/[\\/]/).filter(Boolean);
  const base = segs.length > 0 ? segs[segs.length - 1] : rp;
  const dotIdx = base.lastIndexOf('.');
  const ext = dotIdx > 0 ? base.slice(dotIdx + 1).toLowerCase() : undefined;
  let lineRange;
  if (isObj && item.range) {
    lineRange = formatLineRangeTag(item.range);
  } else if (isObj && item.startLine && item.endLine) {
    lineRange = `#Line ${item.startLine}-${item.endLine}`;
  } else if (isObj && item.startLine) {
    lineRange = `#Line ${item.startLine}`;
  }
  return {
    relativePath: rp,
    target: base,
    ext,
    lineRange,
    cached: Boolean(isObj && item.cached),
    cacheMode: isObj && item.cached ? String(item.cacheMode || 'hit') : undefined,
    cachedRange: isObj && item.cachedRange ? formatLineRangeTag(item.cachedRange) : undefined,
    ok: isObj ? item.ok !== false : true,
  };
}

function buildDynamicGroupSummary(tools) {
  if (!tools || tools.length === 0) return 'Working...';
  const seen = [];
  for (const t of tools) {
    const key = t.groupKey || 'actions';
    if (!seen.includes(key)) seen.push(key);
  }
  if (seen.length === 1 && seen[0] === 'analyze') return 'Analyzed files';
  const phrases = seen.map((k) => CATEGORY_PHRASES[k] || 'ran tools');
  if (phrases.length === 1) return capitalize(phrases[0]);
  if (phrases.length === 2) return capitalize(`${phrases[0]} and ${phrases[1]}`);
  return capitalize(`${phrases.slice(0, -1).join(', ')} and ${phrases[phrases.length - 1]}`);
}

function summarizeShortLoopResponse(raw) {
  if (!raw) return '';
  const clean = String(raw)
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .split(/\r?\n/)
    .map((ln) => ln.replace(/^\s*[|#>*\-+\d.)]+\s*/g, '').replace(/[*_`~|]+/g, '').trim())
    .filter((ln) => ln.length >= 4);
  const line = (clean[clean.length - 1] || '').replace(/\s+/g, ' ').trim();
  if (!line) return '';
  return line.length > 76 ? `${line.slice(0, 75).trimEnd()}…` : line;
}

function formatExploreShellCmd(rel, maxDepth = 3, recursive = true) {
  const cleanRel = String(rel || '.').trim() || '.';
  if (!recursive || maxDepth <= 1) return `ls -la ${cleanRel}`;
  return `find ${cleanRel} -maxdepth ${maxDepth}`;
}

function extractOutputPreview(toolName, rawOutput) {
  if (!rawOutput) return undefined;
  try {
    const parsed = JSON.parse(rawOutput);
    const listFallback =
      Array.isArray(parsed.entries) && parsed.entries.length > 0
        ? parsed.entries.join('\n')
        : Array.isArray(parsed.matches) && parsed.matches.length > 0
          ? parsed.matches.join('\n')
          : '';
    const parts = [parsed.stdout || listFallback, parsed.stderr, parsed.error, parsed.output]
      .map((v) => (typeof v === 'string' ? v.trim() : ''))
      .filter(Boolean);
    const clean = parts.join('\n');
    if (!clean) return undefined;
    return clean.length > 4000 ? `${clean.slice(0, 4000)}\n…` : clean;
  } catch {
    if (toolName === 'run_command' || toolName === 'list_files' || toolName === 'search_code') {
      const clean = String(rawOutput).trim();
      return clean ? (clean.length > 4000 ? `${clean.slice(0, 4000)}\n…` : clean) : undefined;
    }
    return undefined;
  }
}

class AgentTreeStore {
  totalEvents = 0;
  lastTopic = 'idle';
  runs = new Map();

  recordEvent(topic) {
    this.totalEvents += 1;
    this.lastTopic = topic;
  }

  summary() {
    let nodeCount = 0;
    for (const run of this.runs.values()) nodeCount += run.nodes.length;
    return { totalEvents: this.totalEvents, lastTopic: this.lastTopic, nodeCount };
  }

  inferPhase(stage, idx, total) {
    const label = `${stage.id || ''} ${stage.name || ''}`.toLowerCase();
    if (idx === 0 || /(take|request|plan|inspect|ba|arch)/.test(label)) return 'planning';
    if (idx === total - 1 || /(done|verify|qa|audit|release|merge)/.test(label)) return 'verification';
    return 'coding';
  }

  describeTool(toolName, rawArgs, isPluginTool) {
    let args = {};
    try { args = JSON.parse(rawArgs || '{}'); } catch { /* ignore */ }
    if (toolName && toolName.startsWith('browser_')) {
      const target = String(args.url || args.selector || args.text || toolName.replace(/^browser_/, ''));
      return {
        verb: 'Browser',
        target,
        ext: 'web',
        phase: 'verification',
        groupKey: 'browser',
        summary: `Browser ${toolName.replace(/^browser_/, '')}: ${target}`,
      };
    }
    if (toolName && (toolName.startsWith('wi_') || toolName.startsWith('mcp__atlassian_jira__'))) {
      const short = toolName.replace(/^mcp__atlassian_jira__/, '');
      const key = String(args.issueKey || args.key || '').trim();
      const map = {
        wi_create: () => ({ verb: 'Created', target: args.issueType ? `${args.issueType}: ${args.summary || 'work item'}` : String(args.summary || 'work item') }),
        jira_create_issue: () => ({ verb: 'Created', target: args.issueType ? `${args.issueType}: ${args.summary || 'Jira issue'}` : String(args.summary || 'Jira issue') }),
        wi_update: () => ({ verb: 'Updated', target: key || 'work item' }),
        jira_update_issue: () => ({ verb: 'Updated', target: key || 'Jira issue' }),
        wi_assign: () => ({ verb: 'Assigned', target: `${key || 'work item'}${args.assignee ? ` -> ${args.assignee}` : ''}` }),
        jira_assign_issue: () => ({ verb: 'Assigned', target: `${key || 'Jira issue'}${args.accountId ? ` -> ${args.accountId}` : ''}` }),
        wi_transition: () => ({ verb: 'Moved', target: `${key || 'work item'}${args.status ? ` -> ${args.status}` : ''}` }),
        jira_transition_issue: () => ({ verb: 'Moved', target: `${key || 'Jira issue'}${args.transition ? ` -> ${args.transition}` : ''}` }),
        wi_comment: () => ({ verb: 'Commented', target: key || 'work item' }),
        jira_add_comment: () => ({ verb: 'Commented', target: key || 'Jira issue' }),
        wi_search: () => ({ verb: 'Searched', target: String(args.query || args.status || 'work items') }),
        jira_search: () => ({ verb: 'Searched Jira', target: String(args.jql || 'issues') }),
        wi_get: () => ({ verb: 'Inspected', target: key || 'work item' }),
        jira_get_issue: () => ({ verb: 'Inspected', target: key || 'Jira issue' }),
        jira_list_projects: () => ({ verb: 'Listed', target: 'Jira projects' }),
        jira_list_transitions: () => ({ verb: 'Listed', target: `${key || 'issue'} transitions` }),
      };
      const meta = (map[short] || (() => ({ verb: 'Tracker', target: short })))();
      const targetStr = String(meta.target).slice(0, 64);
      const isRead = /search|get|list/i.test(short);
      return {
        verb: meta.verb,
        target: targetStr,
        ext: 'tracker',
        phase: isRead ? 'indexing' : 'coding',
        groupKey: 'plugin',
        summary: `${meta.verb} ${targetStr}`,
      };
    }
    if (toolName === 'ask_user_input') {
      const label = String(args.title || 'User input');
      return { verb: 'Asked User', target: label.slice(0, 64), ext: 'plugin', phase: 'planning', groupKey: 'plugin', summary: `Asked User: ${label}` };
    }
    if (isPluginTool) {
      return { verb: 'Plugin', target: toolName, ext: 'plugin', phase: 'coding', groupKey: 'plugin', summary: `Plugin: ${toolName}` };
    }
    const pathVal = String(args.relativePath || args.path || args.filePath || args.file || '.');
    const parts = pathVal.split(/[\\/]/).filter(Boolean);
    const target = parts.length > 0 ? parts[parts.length - 1] : pathVal;
    const dotIdx = target.lastIndexOf('.');
    const ext = dotIdx > 0 ? target.slice(dotIdx + 1).toLowerCase() : undefined;

    if (toolName === 'list_files') {
      const rec = args.recursive !== false;
      const depth = Math.max(1, Number(args.maxDepth ?? (rec ? 3 : 1)));
      const cmd = formatExploreShellCmd(pathVal, depth, rec);
      return { verb: 'Ran', target: cmd, fullPath: pathVal, phase: 'indexing', groupKey: 'command', summary: `Ran ${cmd}` };
    }
    if (toolName === 'search_code') {
      const pat = String(args.pattern || target);
      const cmd = `grep -rn ${JSON.stringify(pat)} ${pathVal || '.'}`;
      return { verb: 'Ran', target: cmd, fullPath: pathVal, phase: 'indexing', groupKey: 'command', summary: `Ran ${cmd}` };
    }
    if (toolName === 'read_file') {
      const lr =
        args.startLine && args.endLine
          ? `#Line ${args.startLine}-${args.endLine}`
          : args.startLine
            ? `#Line ${args.startLine}`
            : undefined;
      return { verb: 'Analyzed', target, fullPath: pathVal, ext, lineRange: lr, phase: 'indexing', groupKey: 'analyze', summary: `Analyzed ${target}` };
    }
    if (toolName === 'read_files') {
      const rawList = Array.isArray(args.relativePaths) ? args.relativePaths : [];
      const subFiles = rawList.map(parseSubFileSpec).filter((f) => Boolean(f.relativePath));
      if (subFiles.length === 1 && subFiles[0]) {
        const only = subFiles[0];
        return {
          verb: 'Analyzed',
          target: only.target,
          fullPath: only.relativePath,
          ext: only.ext,
          lineRange: only.lineRange,
          phase: 'indexing',
          groupKey: 'analyze',
          summary: `Analyzed ${only.target}`,
        };
      }
      const label = `${subFiles.length} files`;
      return {
        verb: 'Analyzed',
        target: label,
        fullPath: subFiles[0]?.relativePath || '.',
        subFiles,
        phase: 'indexing',
        groupKey: 'analyze',
        summary: `Analyzed ${label}`,
      };
    }
    if (toolName === 'query_conversation_db') {
      const sql = String(args.sql || '');
      const m = sql.match(/\bFROM\s+([a-z0-9_]+)/i);
      const tbl = m ? m[1] : 'conversation_activities';
      return { verb: 'Queried', target: tbl, ext: 'db', phase: 'indexing', groupKey: 'db', summary: `Queried ${tbl}` };
    }
    if (toolName === 'write_file') return { verb: 'Created', target, fullPath: pathVal, ext, phase: 'coding', groupKey: 'edit', summary: `Created ${target}` };
    if (toolName === 'edit_file') return { verb: 'Edited', target, fullPath: pathVal, ext, phase: 'coding', groupKey: 'edit', summary: `Edited ${target}` };
    if (toolName === 'run_command') {
      const cmd = String(args.command || 'command');
      return { verb: 'Ran', target: cmd, ext: 'sh', phase: 'testing', groupKey: 'command', summary: `Ran ${cmd}` };
    }
    if (toolName === 'load_skill') {
      const skillSlug = String(args.slug || 'skill');
      const label = args.filePath ? `${skillSlug}/${args.filePath}` : skillSlug;
      return { verb: 'Loaded Skill', target: label, ext: 'skill', phase: 'indexing', groupKey: 'skill', summary: `Loaded Skill ${label}` };
    }
    if (toolName === 'run_skill_script') {
      const label = `${String(args.slug || 'skill')}/${String(args.scriptPath || 'script')}`;
      return { verb: 'Ran Script', target: label, ext: 'sh', phase: 'testing', groupKey: 'command', summary: `Ran Script ${label}` };
    }
    if (toolName === 'load_mcp_tools') {
      const srv = String(args.serverId || args.serverName || 'mcp');
      return { verb: 'Connected MCP', target: srv, ext: 'plugin', phase: 'indexing', groupKey: 'plugin', summary: `Connected MCP ${srv}` };
    }
    return { verb: 'Used', target: toolName, phase: 'coding', groupKey: 'actions', summary: toolName };
  }

  resolveStageIdx(stages, toolName, phase, explicitStageId) {
    if (!stages || stages.length === 0) return -1;
    if (explicitStageId) {
      const found = stages.findIndex((s) => s.id === explicitStageId);
      if (found >= 0) return found;
    }
    const n = stages.length;
    if (n <= 1) return 0;
    if (phase === 'testing') return n - 1;
    if (phase === 'coding' || toolName === 'write_file' || toolName === 'edit_file' || toolName === 'run_command') {
      return n >= 4 ? 2 : n >= 3 ? 1 : 0;
    }
    return n >= 3 ? 1 : 0;
  }

  upsertNode(run, node) {
    const idx = run.nodes.findIndex((n) => n.id === node.id);
    const now = Date.now();
    const existing = idx >= 0 ? run.nodes[idx] : null;
    const next = {
      ...(existing || {}),
      ...node,
      startedAt: existing ? existing.startedAt : (node.startedAt || now),
      completedAt:
        node.completedAt !== undefined
          ? node.completedAt
          : (node.status === 'completed' || node.status === 'error' || node.status === 'canceled' ? now : undefined),
    };
    if (idx >= 0) run.nodes[idx] = next;
    else run.nodes.push(next);
  }

  ensureStageNode(run, stageIdx, status) {
    const s = run.stages[stageIdx];
    if (!s) return null;
    const existing = run.nodes.find((n) => n.id === s.id);
    this.upsertNode(run, {
      id: s.id,
      parentId: null,
      nodeType: 'stage',
      taskId: run.taskId,
      phase: this.inferPhase(s, stageIdx, run.stages.length),
      status: status || (existing ? existing.status : 'executing'),
      summary: s.name,
    });
    return s.id;
  }

  ensureWorkerNode(run, stageId, laneId, agentName, mode, parentLaneId) {
    const workerId = `${stageId}::worker::${laneId}`;
    const parentNodeId = parentLaneId ? `${stageId}::worker::${parentLaneId}` : stageId;
    const existing = run.nodes.find((n) => n.id === workerId);
    if (!existing) {
      this.upsertNode(run, {
        id: workerId,
        parentId: parentNodeId,
        stageId,
        nodeType: 'worker',
        taskId: run.taskId,
        phase: mode === 'read_only' ? 'planning' : 'coding',
        status: 'executing',
        summary: agentName || laneId,
      });
    }
    return workerId;
  }

  ensureActionGroup(run, parentContainerId, phase) {
    const groupId = parentContainerId ? `${parentContainerId}::actions` : `plain::loop::${run.loopIndex}`;
    const existing = run.nodes.find((n) => n.id === groupId);
    if (!existing) {
      this.upsertNode(run, {
        id: groupId,
        parentId: parentContainerId || null,
        nodeType: 'group',
        loopIndex: run.loopIndex,
        taskId: run.taskId,
        phase: phase || 'coding',
        status: 'executing',
        summary: '',
      });
    }
    run.activeGroupId = groupId;
    return groupId;
  }

  clearLiveResponseOnGroup(run, groupId) {
    const grp = run.nodes.find((n) => n.id === groupId);
    if (grp && grp.liveResponse) this.upsertNode(run, { ...grp, liveResponse: '' });
  }

  ensureWorkerCachedLeaf(run, workerId, ts) {
    if (!run || !workerId) return;
    const worker = run.nodes.find((n) => n.id === workerId && n.nodeType === 'worker');
    if (!worker || worker.status !== 'completed') return;
    const hasChildWorker = run.nodes.some((n) => n.parentId === workerId && n.nodeType === 'worker');
    if (hasChildWorker) return;
    const groupIds = new Set(run.nodes.filter((n) => n.parentId === workerId && n.nodeType === 'group').map((g) => g.id));
    const hasToolLeaf = run.nodes.some((n) => n.parentId && groupIds.has(n.parentId) && n.nodeType === 'tool');
    if (hasToolLeaf) return;
    const now = ts || worker.completedAt || worker.startedAt || Date.now();
    const groupId = `${workerId}::actions`;
    this.upsertNode(run, {
      id: groupId,
      parentId: workerId,
      stageId: worker.stageId,
      nodeType: 'group',
      loopIndex: run.loopIndex || 0,
      taskId: run.taskId,
      phase: worker.phase || 'planning',
      status: 'completed',
      summary: 'Used cached context',
      liveResponse: '',
      startedAt: worker.startedAt || now,
      completedAt: now,
    });
    this.upsertNode(run, {
      id: `${workerId}::cached`,
      parentId: groupId,
      stageId: worker.stageId,
      nodeType: 'tool',
      groupKey: 'db',
      taskId: run.taskId,
      phase: worker.phase || 'planning',
      status: 'completed',
      summary: 'Used cached context',
      verb: 'Used',
      target: 'cached context',
      ext: 'db',
      cacheMode: 'hit',
      startedAt: worker.startedAt || now,
      completedAt: now,
    });
  }

  syncGroupStatuses(run) {
    for (const grp of run.nodes) {
      if (grp.nodeType !== 'group') continue;
      const kids = run.nodes.filter((n) => n.parentId === grp.id && n.nodeType === 'tool');
      if (kids.length === 0) continue;
      const anyBusy = kids.some((k) => k.status === 'executing' || k.status === 'thinking');
      const anyError = kids.some((k) => k.status === 'error');
      const anyCanceled = kids.some((k) => k.status === 'canceled');
      const parentWorker = grp.parentId ? run.nodes.find((n) => n.id === grp.parentId) : null;
      const parentFinished = Boolean(
        parentWorker &&
          parentWorker.status !== 'executing' &&
          parentWorker.status !== 'thinking'
      );
      const isCurrentActiveGroup = Boolean(run.active && !parentFinished && grp.id === run.activeGroupId);
      const nextStatus = anyBusy || isCurrentActiveGroup ? 'executing' : anyCanceled ? 'canceled' : anyError ? 'error' : 'completed';
      const nextSummary = buildDynamicGroupSummary(kids);
      const nextLive = nextStatus === 'executing' ? grp.liveResponse : '';
      if (grp.status !== nextStatus || grp.summary !== nextSummary || grp.liveResponse !== nextLive) {
        this.upsertNode(run, { ...grp, status: nextStatus, summary: nextSummary, liveResponse: nextLive });
      }
    }
  }

  completeStagesUpTo(run, inclusiveIdx) {
    if (!run.hasStages || inclusiveIdx < 0) return;
    const limit = Math.min(inclusiveIdx, run.stages.length - 1);
    for (let i = 0; i <= limit; i++) {
      const s = run.stages[i];
      const cur = run.nodes.find((n) => n.id === s.id);
      const hasStageChildren = run.nodes.some((n) => n.parentId === s.id);
      if (cur && cur.status === 'skipped') continue;
      if (cur && !hasStageChildren) {
        this.upsertNode(run, {
          ...cur,
          status: 'skipped',
          completedAt: cur.startedAt || Date.now(),
        });
      } else if (cur && cur.status !== 'completed') {
        this.upsertNode(run, {
          ...cur,
          id: s.id,
          parentId: null,
          nodeType: 'stage',
          taskId: run.taskId,
          phase: this.inferPhase(s, i, run.stages.length),
          status: 'completed',
          summary: s.name,
        });
      }
    }
  }

  startRun(payload) {
    const key = payload.messageId || payload.taskId || 'default';
    const stages = Array.isArray(payload.stages) ? payload.stages.filter((s) => s && s.enabled !== false) : [];
    const hasStages = stages.length > 0;
    const run = {
      key,
      taskId: payload.taskId || key,
      messageId: payload.messageId,
      workspacePath: payload.workspacePath || '',
      stages,
      hasStages,
      loopIndex: 0,
      active: true,
      activeGroupId: null,
      nodes: [],
    };
    if (!hasStages) this.ensureActionGroup(run, null, 'planning');
    this.runs.set(key, run);
    return run;
  }

  getRun(payload) {
    const key = (payload && (payload.messageId || payload.taskId)) || 'default';
    return this.runs.get(key);
  }
}

module.exports = {
  AgentTreeStore,
  buildDynamicGroupSummary,
  extractOutputPreview,
  formatExploreShellCmd,
  formatLineRangeTag,
  parseSubFileSpec,
  summarizeShortLoopResponse,
};
