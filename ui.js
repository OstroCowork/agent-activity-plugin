var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// plugins/agent-activity-plugin/ui.tsx
var ui_exports = {};
__export(ui_exports, {
  default: () => AgentActivityTree,
  slot: () => slot
});
module.exports = __toCommonJS(ui_exports);
var import_react5 = __toESM(require("react"));

// plugins/agent-activity-plugin/src/ActivityBranches.tsx
var import_react4 = __toESM(require("react"));

// plugins/agent-activity-plugin/src/treeHelpers.tsx
var import_react = __toESM(require("react"));
var EXT_BADGES = {
  ts: { label: "TS", cls: "text-sky-400" },
  tsx: { label: "\u269B", cls: "text-sky-400" },
  js: { label: "JS", cls: "text-amber-300" },
  jsx: { label: "\u269B", cls: "text-amber-300" },
  mjs: { label: "JS", cls: "text-amber-300" },
  cjs: { label: "JS", cls: "text-amber-300" },
  html: { label: "<>", cls: "text-amber-200" },
  sql: { label: "SQL", cls: "text-emerald-300" },
  json: { label: "{}", cls: "text-amber-200" },
  md: { label: "M", cls: "text-slate-300" },
  css: { label: "#", cls: "text-sky-300" },
  db: { label: "DB", cls: "text-emerald-300" },
  sh: { label: ">_", cls: "text-purple-300" },
  skill: { label: "SK", cls: "text-fuchsia-300" },
  web: { label: "\u{1F310}", cls: "text-sky-300" },
  plugin: { label: "\u26A1", cls: "text-sky-300" },
  tracker: { label: "WI", cls: "text-sky-300" }
};
var SHIMMER_STYLE_ID = "ostro-plugin-shimmer-style";
var SHIMMER_CSS = '.ostro-chev{display:inline-block;transition:transform .15s ease}details[open]>summary .ostro-chev{transform:rotate(90deg)}details.ostro-tree summary::-webkit-details-marker,details.ostro-tree summary::marker,details.ostro-cmd summary::-webkit-details-marker,details.ostro-cmd summary::marker,details.ostro-subfiles summary::-webkit-details-marker,details.ostro-subfiles summary::marker{display:none;content:""}@keyframes ostroTextHighlight{0%{background-position:200% 0}100%{background-position:-200% 0}}.ostro-text-highlighter{display:inline-block;background:linear-gradient(90deg,#64748b 0%,#bae6fd 50%,#64748b 100%);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;animation:ostroTextHighlight 3.6s ease-in-out infinite;font-weight:500}details.ostro-stage[open]>summary .ostro-stage-label,details.ostro-worker[open]>summary .ostro-worker-label,details.ostro-group[open]>summary .ostro-group-label{background:none!important;-webkit-background-clip:initial!important;background-clip:initial!important;-webkit-text-fill-color:#94a3b8!important;color:#94a3b8!important;animation:none!important;font-weight:400}';
function ensureShimmerStyle() {
  if (typeof document === "undefined") return;
  let el = document.getElementById(SHIMMER_STYLE_ID);
  if (!el) {
    el = document.createElement("style");
    el.id = SHIMMER_STYLE_ID;
    document.head.appendChild(el);
  }
  if (el.textContent !== SHIMMER_CSS) {
    el.textContent = SHIMMER_CSS;
  }
}
function useSecondClock(active) {
  const [now, setNow] = (0, import_react.useState)(() => Date.now());
  (0, import_react.useEffect)(() => {
    if (!active) return void 0;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1e3);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
function Chevron() {
  return /* @__PURE__ */ import_react.default.createElement("span", { className: "ostro-chev ml-1 text-slate-500" }, "\u203A");
}
var isBusy = (n) => n.status !== "completed" && n.status !== "error" && n.status !== "idle" && n.status !== "canceled" && n.status !== "skipped";
function formatDuration(startMs, endMs, isRunning = false) {
  const elapsedSec = Math.max(0, Math.floor((endMs - startMs) / 1e3));
  const sec = isRunning ? elapsedSec : Math.max(1, elapsedSec);
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}
function formatPromptCwd(wsPath) {
  const clean = (wsPath || "").trim();
  if (!clean) return "~";
  const parts = clean.split(/[\\/]/).filter(Boolean);
  if (parts.length <= 2) return clean;
  return `~/.../${parts[parts.length - 1]}`;
}
function summarizeCommand(rawCmd) {
  let s = String(rawCmd || "").split(/\r?\n/)[0].trim();
  if (!s) return "command";
  for (let i = 0; i < 4; i++) {
    const stripped = s.replace(/^(?:export|unset)\s+[^&;]+?\s*(?:&&|;)\s*/i, "").replace(/^cd\s+(?:"[^"]*"|'[^']*'|[^&;]+?)\s*(?:&&|;)\s*/i, "").trim();
    if (stripped === s || !stripped) break;
    s = stripped;
  }
  s = s.replace(/(?:"(\/(?:[^"\\]|\\.)+)"|'(\/(?:[^'\\]|\\.)+)'|(\/(?:[^\n&;|"'`]+\/)+[^\s&;|"'`]+))/g, (_m, qd, qs, bare) => {
    const p = qd || qs || bare || "";
    const segs = p.split("/").filter(Boolean);
    if (segs.length <= 2) return qd ? `"${p}"` : qs ? `'${p}'` : p;
    return `.../${segs[segs.length - 1]}`;
  });
  s = s.replace(/\s+/g, " ").trim();
  return s.length > 52 ? `${s.slice(0, 50)}\u2026` : s;
}

// plugins/agent-activity-plugin/src/ToolRow.tsx
var import_react3 = __toESM(require("react"));

// plugins/agent-activity-plugin/src/CommandExpandableCard.tsx
var import_react2 = __toESM(require("react"));
function CommandExpandableCard({
  node,
  active,
  colorClass,
  workspacePath,
  onOpenRight
}) {
  const [open, setOpen] = (0, import_react2.useState)(false);
  const [copied, setCopied] = (0, import_react2.useState)(false);
  const cmdText = String(node.target || node.summary || "").trim();
  const shortCmd = summarizeCommand(cmdText);
  const promptCwd = formatPromptCwd(node.workspacePath || workspacePath);
  const handleCopy = (ev) => {
    ev.stopPropagation();
    const text = node.outputPreview ? `${cmdText}

${node.outputPreview}` : cmdText;
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };
  return /* @__PURE__ */ import_react2.default.createElement("div", { className: "ostro-cmd" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: `flex items-center gap-1.5 leading-relaxed ${colorClass}` }, /* @__PURE__ */ import_react2.default.createElement("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}` }, node.verb || "Ran"), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      onClick: () => setOpen((v) => !v),
      title: open ? "Collapse command output" : "Expand command output",
      className: `inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 text-left font-medium hover:text-white hover:underline ${active ? "ostro-text-highlighter" : "text-slate-200"}`
    },
    /* @__PURE__ */ import_react2.default.createElement("span", { className: "truncate" }, shortCmd),
    node.cacheMode && node.cacheMode !== "fresh" && /* @__PURE__ */ import_react2.default.createElement(
      "span",
      {
        title: "Served from DB SHA-256 directory cache",
        style: {
          fontSize: 9.5,
          padding: "0px 5px",
          borderRadius: 4,
          border: "1px solid rgba(16,185,129,0.35)",
          backgroundColor: "rgba(16,185,129,0.1)",
          color: "#6ee7b7"
        },
        className: "shrink-0 font-mono"
      },
      "cached"
    ),
    /* @__PURE__ */ import_react2.default.createElement("span", { className: `ostro-chev shrink-0 text-slate-500 transition-transform ${open ? "rotate-90" : ""}` }, "\u203A")
  )), open && /* @__PURE__ */ import_react2.default.createElement("div", { className: "mt-1.5 ml-1 overflow-hidden rounded-lg border border-[#2a2c36] bg-[#0b0c10] shadow-inner" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "flex items-start justify-between gap-2 border-b border-[#22242e] bg-[#14151b] px-3 py-1.5 font-mono text-[11px]" }, /* @__PURE__ */ import_react2.default.createElement("div", { className: "min-w-0 flex-1 break-all leading-relaxed" }, /* @__PURE__ */ import_react2.default.createElement("span", { className: "text-slate-400" }, promptCwd, " $ "), /* @__PURE__ */ import_react2.default.createElement("span", { className: "text-amber-300" }, cmdText)), /* @__PURE__ */ import_react2.default.createElement("div", { className: "mt-0.5 flex shrink-0 items-center gap-1" }, onOpenRight && /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      onClick: onOpenRight,
      title: "Open terminal in right section",
      className: "inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-300 hover:bg-[#232530] hover:text-white"
    },
    /* @__PURE__ */ import_react2.default.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", className: "h-3.5 w-3.5" }, /* @__PURE__ */ import_react2.default.createElement("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }), /* @__PURE__ */ import_react2.default.createElement("line", { x1: "15", y1: "4", x2: "15", y2: "20" })),
    /* @__PURE__ */ import_react2.default.createElement("span", null, "Open")
  ), /* @__PURE__ */ import_react2.default.createElement(
    "button",
    {
      type: "button",
      onClick: handleCopy,
      title: "Copy command and output",
      className: "cursor-pointer rounded p-1 text-slate-400 hover:bg-[#232530] hover:text-slate-200"
    },
    copied ? /* @__PURE__ */ import_react2.default.createElement("span", { className: "text-[10px] font-sans text-emerald-400" }, "Copied") : /* @__PURE__ */ import_react2.default.createElement("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", className: "h-3.5 w-3.5" }, /* @__PURE__ */ import_react2.default.createElement("rect", { x: "9", y: "9", width: "13", height: "13", rx: "2" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" }))
  ))), /* @__PURE__ */ import_react2.default.createElement("pre", { className: "max-h-64 overflow-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap" }, node.outputPreview || (active ? "Running command..." : "No output captured."))));
}

// plugins/agent-activity-plugin/src/ToolRow.tsx
function CacheBadge({ mode, cachedRange }) {
  if (!mode || mode === "fresh") return null;
  const isDelta = mode === "delta";
  return /* @__PURE__ */ import_react3.default.createElement(
    "span",
    {
      title: isDelta && cachedRange ? `DB SHA-256 cached ${cachedRange}; fetched extra lines only` : "Served from DB SHA-256 cache",
      style: {
        fontSize: 9.5,
        padding: "0px 5px",
        borderRadius: 4,
        border: isDelta ? "1px solid rgba(56,189,248,0.35)" : "1px solid rgba(16,185,129,0.35)",
        backgroundColor: isDelta ? "rgba(56,189,248,0.1)" : "rgba(16,185,129,0.1)",
        color: isDelta ? "#7dd3fc" : "#6ee7b7"
      },
      className: "shrink-0 font-mono"
    },
    isDelta ? "+extra" : "cached"
  );
}
function ToolRow({
  node,
  active,
  workspacePath,
  executePluginCommand
}) {
  const openViewer = (ev, showDiff = false, override) => {
    if (ev) ev.stopPropagation();
    if (!executePluginCommand) return;
    void executePluginCommand("agent-activity.openNode", {
      ...node,
      ...override || {},
      showDiff,
      workspacePath: node.workspacePath || workspacePath || ""
    });
  };
  const badge = node.ext ? EXT_BADGES[node.ext] : void 0;
  const isCommand = node.groupKey === "command";
  const colorClass = node.status === "error" ? "text-rose-400" : node.status === "canceled" ? "text-amber-300/80" : "text-slate-400";
  if (isCommand) {
    return /* @__PURE__ */ import_react3.default.createElement(
      CommandExpandableCard,
      {
        node,
        active,
        colorClass,
        workspacePath,
        onOpenRight: executePluginCommand ? (ev) => openViewer(ev, false) : void 0
      }
    );
  }
  if (Array.isArray(node.subFiles) && node.subFiles.length > 1) {
    const cachedCount = node.subFiles.filter((f) => f.cached || f.cacheMode && f.cacheMode !== "fresh").length;
    return /* @__PURE__ */ import_react3.default.createElement("details", { open: true, className: `ostro-subfiles ${colorClass}` }, /* @__PURE__ */ import_react3.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center gap-1.5 leading-relaxed select-none hover:text-slate-200" }, /* @__PURE__ */ import_react3.default.createElement("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}` }, node.verb || "Analyzed"), /* @__PURE__ */ import_react3.default.createElement("span", { className: `font-medium ${active ? "ostro-text-highlighter" : "text-slate-200"}` }, node.target || `${node.subFiles.length} files`), cachedCount > 0 && /* @__PURE__ */ import_react3.default.createElement(
      "span",
      {
        style: {
          fontSize: 9.5,
          padding: "0px 5px",
          borderRadius: 4,
          border: "1px solid rgba(16,185,129,0.35)",
          backgroundColor: "rgba(16,185,129,0.1)",
          color: "#6ee7b7"
        },
        className: "shrink-0 font-mono"
      },
      cachedCount,
      "/",
      node.subFiles.length,
      " cached"
    ), /* @__PURE__ */ import_react3.default.createElement(Chevron, null)), /* @__PURE__ */ import_react3.default.createElement(
      "div",
      {
        style: {
          marginTop: 3,
          marginLeft: 14,
          paddingLeft: 10,
          borderLeft: "1px solid rgba(148,163,184,0.16)",
          display: "flex",
          flexDirection: "column",
          gap: 3
        }
      },
      node.subFiles.map((sf, idx) => {
        const sfBadge = sf.ext ? EXT_BADGES[sf.ext] : void 0;
        const sfOk = sf.ok !== false;
        const sfContent = /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, sfBadge && /* @__PURE__ */ import_react3.default.createElement("span", { className: `shrink-0 font-mono text-[10px] font-bold ${sfBadge.cls}` }, sfBadge.label), /* @__PURE__ */ import_react3.default.createElement("span", { className: `truncate font-medium ${sfOk ? "text-slate-200" : "text-rose-400/80"}` }, sf.target || sf.relativePath), sf.lineRange && /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 font-mono text-[10px] text-slate-400" }, sf.lineRange), !sfOk && /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 font-mono text-[9.5px] text-rose-400/80" }, "(not found)"), sfOk && /* @__PURE__ */ import_react3.default.createElement(CacheBadge, { mode: sf.cacheMode, cachedRange: sf.cachedRange }));
        return /* @__PURE__ */ import_react3.default.createElement("div", { key: `${sf.relativePath}-${idx}`, className: "flex items-center gap-1.5 text-[11.5px] leading-relaxed text-slate-400" }, /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 text-slate-500" }, "Analyzed"), sfOk && executePluginCommand ? /* @__PURE__ */ import_react3.default.createElement(
          "button",
          {
            type: "button",
            onClick: (ev) => openViewer(ev, false, {
              target: sf.target,
              fullPath: sf.relativePath,
              ext: sf.ext,
              lineRange: sf.lineRange,
              groupKey: "analyze"
            }),
            title: `Click to view ${sf.relativePath}${sf.lineRange ? ` (${sf.lineRange})` : ""}`,
            className: "inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline"
          },
          sfContent
        ) : /* @__PURE__ */ import_react3.default.createElement("span", { className: "inline-flex min-w-0 max-w-full items-center gap-1.5" }, sfContent));
      })
    ));
  }
  const canOpenReadOnly = node.groupKey === "analyze" || node.groupKey === "edit" || node.groupKey === "explore" || node.groupKey === "browser";
  const hasDiffStats = typeof node.added === "number" && node.added > 0 || typeof node.removed === "number" && node.removed > 0;
  const fileLabel = /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, badge && /* @__PURE__ */ import_react3.default.createElement("span", { className: `shrink-0 font-mono text-[10px] font-bold ${badge.cls}` }, badge.label), /* @__PURE__ */ import_react3.default.createElement("span", { className: `truncate font-medium ${active ? "ostro-text-highlighter" : "text-slate-200"}` }, node.target || node.summary), node.lineRange && /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 font-mono text-[10px] text-slate-400" }, node.lineRange), /* @__PURE__ */ import_react3.default.createElement(CacheBadge, { mode: node.cacheMode, cachedRange: node.cachedRange }));
  const diffLabel = hasDiffStats ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, typeof node.added === "number" && node.added > 0 && /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 font-mono text-[10px] text-emerald-400" }, "+", node.added), typeof node.removed === "number" && node.removed > 0 && /* @__PURE__ */ import_react3.default.createElement("span", { className: "shrink-0 font-mono text-[10px] text-rose-400" }, "-", node.removed)) : null;
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: `flex items-center gap-1.5 leading-relaxed ${colorClass}` }, /* @__PURE__ */ import_react3.default.createElement("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}` }, node.verb || "Step"), canOpenReadOnly && executePluginCommand ? /* @__PURE__ */ import_react3.default.createElement(import_react3.default.Fragment, null, /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      type: "button",
      onClick: (ev) => openViewer(ev, false),
      title: "Click to view file",
      className: "inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline"
    },
    fileLabel
  ), diffLabel && /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      type: "button",
      "data-diff-trigger": "true",
      onClick: (ev) => openViewer(ev, true),
      title: "Click to view diff",
      className: "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] hover:bg-white/10"
    },
    diffLabel
  )) : /* @__PURE__ */ import_react3.default.createElement("span", { className: "inline-flex min-w-0 max-w-full items-center gap-1.5" }, fileLabel, diffLabel));
}

// plugins/agent-activity-plugin/src/ActivityBranches.tsx
function ActionGroupBranch({
  group,
  tools,
  busyToolIds,
  workspacePath,
  executePluginCommand,
  onSelectNode
}) {
  const grpBusy = isBusy(group) || tools.some(isBusy);
  const hasRunningLeaf = tools.some((t) => busyToolIds.has(t.id));
  if (tools.length === 0) {
    if (!grpBusy) return null;
    if (group.liveResponse) {
      return /* @__PURE__ */ import_react4.default.createElement("div", { className: "truncate max-w-[520px] text-[11px] leading-relaxed text-slate-300" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "ostro-text-highlighter" }, group.liveResponse));
    }
    return /* @__PURE__ */ import_react4.default.createElement("div", { className: "text-[11px]" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "ostro-text-highlighter" }, "Thinking..."));
  }
  return /* @__PURE__ */ import_react4.default.createElement("details", { open: true, className: "ostro-group" }, /* @__PURE__ */ import_react4.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: grpBusy ? "ostro-group-label ostro-text-highlighter" : "text-slate-300" }, group.summary || "Thinking & planning"), /* @__PURE__ */ import_react4.default.createElement(Chevron, null)), /* @__PURE__ */ import_react4.default.createElement(
    "div",
    {
      style: {
        marginTop: 4,
        marginLeft: 14,
        paddingLeft: 10,
        borderLeft: "1px solid rgba(148,163,184,0.16)",
        display: "flex",
        flexDirection: "column",
        gap: 4
      }
    },
    tools.map((n) => {
      if (n.nodeType === "thought" || n.nodeType === "message") {
        return null;
      }
      return /* @__PURE__ */ import_react4.default.createElement(
        ToolRow,
        {
          key: n.id,
          node: n,
          active: busyToolIds.has(n.id),
          workspacePath,
          executePluginCommand,
          onSelectNode
        }
      );
    }),
    grpBusy && group.liveResponse && !hasRunningLeaf && /* @__PURE__ */ import_react4.default.createElement("div", { className: "truncate max-w-[520px] pt-0.5 text-[11px] leading-relaxed text-slate-300" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "ostro-text-highlighter" }, group.liveResponse)),
    grpBusy && !hasRunningLeaf && !group.liveResponse && /* @__PURE__ */ import_react4.default.createElement("div", { className: "pt-0.5 text-[11px]" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "ostro-text-highlighter" }, "Thinking..."))
  ));
}
function WorkerBranch({
  worker,
  workersByParent,
  groupsByParent,
  toolsByGroup,
  busyToolIds,
  workspacePath,
  executePluginCommand,
  onSelectNode
}) {
  const wGroups = groupsByParent.get(worker.id) ?? [];
  const childWorkers = workersByParent.get(worker.id) ?? [];
  const wBusy = isBusy(worker) || childWorkers.some(isBusy) || wGroups.some((g) => isBusy(g) || (toolsByGroup.get(g.id) ?? []).some(isBusy));
  const wDuration = formatDuration(worker.startedAt, worker.completedAt || Date.now());
  return /* @__PURE__ */ import_react4.default.createElement("details", { open: true, className: "ostro-worker" }, /* @__PURE__ */ import_react4.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200" }, /* @__PURE__ */ import_react4.default.createElement(
    "span",
    {
      className: wBusy ? "ostro-worker-label ostro-text-highlighter" : worker.status === "error" ? "text-rose-400" : worker.status === "canceled" ? "text-amber-300/90" : "text-sky-300/90"
    },
    worker.summary
  ), /* @__PURE__ */ import_react4.default.createElement("span", { className: "ml-1.5 text-[10px] text-slate-500" }, wDuration), (wGroups.length > 0 || childWorkers.length > 0 || wBusy) && /* @__PURE__ */ import_react4.default.createElement(Chevron, null)), wGroups.length > 0 && /* @__PURE__ */ import_react4.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1" }, wGroups.map((g) => /* @__PURE__ */ import_react4.default.createElement(
    ActionGroupBranch,
    {
      key: g.id,
      group: g,
      tools: toolsByGroup.get(g.id) ?? [],
      busyToolIds,
      workspacePath,
      executePluginCommand,
      onSelectNode
    }
  ))), wGroups.length === 0 && childWorkers.length === 0 && wBusy && /* @__PURE__ */ import_react4.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10 }, className: "text-[11px]" }, /* @__PURE__ */ import_react4.default.createElement("span", { className: "ostro-text-highlighter" }, "Thinking...")), childWorkers.length > 0 && /* @__PURE__ */ import_react4.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1.5" }, childWorkers.map((cw) => /* @__PURE__ */ import_react4.default.createElement(
    WorkerBranch,
    {
      key: cw.id,
      worker: cw,
      workersByParent,
      groupsByParent,
      toolsByGroup,
      busyToolIds,
      workspacePath,
      executePluginCommand,
      onSelectNode
    }
  ))));
}

// plugins/agent-activity-plugin/ui.tsx
var slot = "chat.tree";
function AgentActivityTree({
  nodes: directNodes,
  slotPayload,
  workspacePath,
  executePluginCommand,
  onSelectNode
}) {
  const nodes = Array.isArray(slotPayload?.nodes) ? slotPayload.nodes : Array.isArray(directNodes) ? directNodes : [];
  const [treeOpen, setTreeOpen] = (0, import_react5.useState)(
    () => nodes.some(isBusy) || nodes.some((n) => n.nodeType === "tool" && !n.stageId)
  );
  (0, import_react5.useEffect)(() => {
    ensureShimmerStyle();
  }, []);
  ensureShimmerStyle();
  const clockNow = useSecondClock(nodes.some(isBusy));
  if (!nodes.length) return null;
  const stages = nodes.filter((n) => !n.parentId && n.nodeType === "stage");
  const rootGroupsAndInterims = nodes.filter(
    (n) => !n.parentId && (n.nodeType === "group" || n.nodeType === "interim")
  );
  const workersByParent = /* @__PURE__ */ new Map();
  const groupsByParent = /* @__PURE__ */ new Map();
  const toolsByGroup = /* @__PURE__ */ new Map();
  for (const n of nodes) {
    if (!n.parentId) continue;
    if (n.nodeType === "worker") {
      const list = workersByParent.get(n.parentId) ?? [];
      list.push(n);
      workersByParent.set(n.parentId, list);
    } else if (n.nodeType === "group") {
      const list = groupsByParent.get(n.parentId) ?? [];
      list.push(n);
      groupsByParent.set(n.parentId, list);
    } else if (n.nodeType === "tool" || n.nodeType === "thought" || n.nodeType === "message") {
      const list = toolsByGroup.get(n.parentId) ?? [];
      list.push(n);
      toolsByGroup.set(n.parentId, list);
    }
  }
  const busyToolIds = new Set(nodes.filter((n) => n.nodeType === "tool" && isBusy(n)).map((n) => n.id));
  if (stages.length === 0) {
    return /* @__PURE__ */ import_react5.default.createElement("div", { className: "space-y-2 py-1 text-[12px] text-slate-400" }, rootGroupsAndInterims.map((item) => {
      if (item.nodeType === "interim") {
        return /* @__PURE__ */ import_react5.default.createElement("div", { key: item.id, className: "py-0.5 text-[12px] leading-relaxed text-slate-200" }, item.summary);
      }
      const tools = toolsByGroup.get(item.id) ?? [];
      const grpRunning = isBusy(item) || tools.some(isBusy);
      if (!grpRunning && tools.length === 0) return null;
      const grpCanceled = !grpRunning && (item.status === "canceled" || tools.some((t) => t.status === "canceled"));
      const minS = tools.reduce((acc, t) => Math.min(acc, t.startedAt || acc), item.startedAt || Date.now());
      const maxE = tools.reduce((acc, t) => Math.max(acc, t.completedAt || Date.now()), item.completedAt || minS);
      const dur = formatDuration(minS, grpRunning ? clockNow : maxE, grpRunning);
      return /* @__PURE__ */ import_react5.default.createElement(
        "details",
        {
          key: item.id,
          open: treeOpen,
          onToggle: (e) => setTreeOpen(e.currentTarget.open),
          className: "ostro-tree"
        },
        /* @__PURE__ */ import_react5.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none" }, /* @__PURE__ */ import_react5.default.createElement(
          "span",
          {
            className: grpRunning ? "ostro-parent-label ostro-text-highlighter" : grpCanceled ? "text-amber-300" : "text-slate-400"
          },
          grpRunning ? `Working... ${dur}` : grpCanceled ? `Stopped (${dur}) \xB7 Canceled` : `Worked for ${dur}`
        ), (tools.length > 0 || grpRunning) && /* @__PURE__ */ import_react5.default.createElement(Chevron, null)),
        /* @__PURE__ */ import_react5.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" } }, /* @__PURE__ */ import_react5.default.createElement(
          ActionGroupBranch,
          {
            group: item,
            tools,
            busyToolIds,
            workspacePath,
            executePluginCommand,
            onSelectNode
          }
        ))
      );
    }));
  }
  const running = nodes.some(isBusy);
  const canceled = !running && nodes.some((n) => n.status === "canceled");
  const minStart = nodes.reduce((acc, n) => Math.min(acc, n.startedAt || acc), Date.now());
  const maxEnd = nodes.reduce((acc, n) => Math.max(acc, n.completedAt || Date.now()), minStart);
  const durationText = formatDuration(minStart, running ? clockNow : maxEnd, running);
  return /* @__PURE__ */ import_react5.default.createElement(
    "details",
    {
      open: treeOpen,
      onToggle: (e) => setTreeOpen(e.currentTarget.open),
      className: "ostro-tree py-1 text-[12px] text-slate-400"
    },
    /* @__PURE__ */ import_react5.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none" }, /* @__PURE__ */ import_react5.default.createElement(
      "span",
      {
        className: running ? "ostro-parent-label ostro-text-highlighter" : canceled ? "text-amber-300" : "text-slate-400"
      },
      running ? `Working... ${durationText}` : canceled ? `Stopped (${durationText}) \xB7 Canceled` : `Worked for ${durationText}`
    ), /* @__PURE__ */ import_react5.default.createElement(Chevron, null)),
    stages.map((stage) => {
      const workers = workersByParent.get(stage.id) ?? [];
      const directGroups = groupsByParent.get(stage.id) ?? [];
      const stageBusy = isBusy(stage) || workers.some(isBusy) || directGroups.some((g) => isBusy(g) || (toolsByGroup.get(g.id) ?? []).some(isBusy));
      const isSkipped = !stageBusy && directGroups.length === 0 && workers.length === 0 && stage.status === "skipped";
      if (isSkipped) {
        return /* @__PURE__ */ import_react5.default.createElement(
          "div",
          {
            key: stage.id,
            className: "ostro-stage flex items-center gap-2 text-[11.5px]",
            style: { marginTop: 5, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.12)" }
          },
          /* @__PURE__ */ import_react5.default.createElement("span", { className: "text-slate-500" }, stage.summary),
          /* @__PURE__ */ import_react5.default.createElement(
            "span",
            {
              style: {
                fontSize: 9.5,
                padding: "0px 6px",
                borderRadius: 4,
                border: "1px solid rgba(148,163,184,0.2)",
                backgroundColor: "rgba(148,163,184,0.06)",
                color: "#64748b"
              },
              className: "font-mono"
            },
            "skipped"
          )
        );
      }
      const stageEnd = stageBusy ? clockNow : stage.completedAt || stage.startedAt;
      const stageDur = formatDuration(stage.startedAt, stageEnd, stageBusy);
      return /* @__PURE__ */ import_react5.default.createElement("details", { key: stage.id, open: true, className: "ostro-stage", style: { marginTop: 6, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" } }, /* @__PURE__ */ import_react5.default.createElement("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200" }, /* @__PURE__ */ import_react5.default.createElement("span", { className: stageBusy ? "ostro-stage-label ostro-text-highlighter" : "text-slate-200 font-medium" }, stage.summary), /* @__PURE__ */ import_react5.default.createElement("span", { className: "ml-2 font-mono text-[11px] text-slate-500" }, stageDur), (directGroups.length > 0 || workers.length > 0 || stageBusy) && /* @__PURE__ */ import_react5.default.createElement(Chevron, null)), directGroups.length > 0 && /* @__PURE__ */ import_react5.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1" }, directGroups.map((g) => /* @__PURE__ */ import_react5.default.createElement(
        ActionGroupBranch,
        {
          key: g.id,
          group: g,
          tools: toolsByGroup.get(g.id) ?? [],
          busyToolIds,
          workspacePath,
          executePluginCommand,
          onSelectNode
        }
      ))), workers.length > 0 && /* @__PURE__ */ import_react5.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1.5" }, workers.map((w) => /* @__PURE__ */ import_react5.default.createElement(
        WorkerBranch,
        {
          key: w.id,
          worker: w,
          workersByParent,
          groupsByParent,
          toolsByGroup,
          busyToolIds,
          workspacePath,
          executePluginCommand,
          onSelectNode
        }
      ))), directGroups.length === 0 && workers.length === 0 && /* @__PURE__ */ import_react5.default.createElement("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10 }, className: "text-[11px] text-slate-500" }, stageBusy ? /* @__PURE__ */ import_react5.default.createElement("span", { className: "ostro-text-highlighter" }, "Thinking...") : stage.status));
    })
  );
}
