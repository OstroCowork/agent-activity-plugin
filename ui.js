var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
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
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/ui.tsx
var ui_exports = {};
__export(ui_exports, {
  default: () => AgentActivityTree,
  slot: () => slot
});
module.exports = __toCommonJS(ui_exports);
var import_react3 = require("react");

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/src/treeHelpers.tsx
var import_react = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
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
  plugin: { label: "\u26A1", cls: "text-sky-300" }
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
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ostro-chev ml-1 text-slate-500", children: "\u203A" });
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

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/src/CommandExpandableCard.tsx
var import_react2 = require("react");
var import_jsx_runtime2 = require("react/jsx-runtime");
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
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "ostro-cmd", children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: `flex items-center gap-1.5 leading-relaxed ${colorClass}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}`, children: node.verb || "Ran" }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          onClick: () => setOpen((v) => !v),
          title: open ? "Collapse command output" : "Expand command output",
          className: `inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1 text-left font-medium hover:text-white hover:underline ${active ? "ostro-text-highlighter" : "text-slate-200"}`,
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "truncate", children: shortCmd }),
            node.cacheMode && node.cacheMode !== "fresh" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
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
                className: "shrink-0 font-mono",
                children: "cached"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: `ostro-chev shrink-0 text-slate-500 transition-transform ${open ? "rotate-90" : ""}`, children: "\u203A" })
          ]
        }
      )
    ] }),
    open && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-1.5 ml-1 overflow-hidden rounded-lg border border-[#2a2c36] bg-[#0b0c10] shadow-inner", children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "flex items-start justify-between gap-2 border-b border-[#22242e] bg-[#14151b] px-3 py-1.5 font-mono text-[11px]", children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "min-w-0 flex-1 break-all leading-relaxed", children: [
          /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: "text-slate-400", children: [
            promptCwd,
            " $ "
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-amber-300", children: cmdText })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: "mt-0.5 flex shrink-0 items-center gap-1", children: [
          onOpenRight && /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
            "button",
            {
              type: "button",
              onClick: onOpenRight,
              title: "Open terminal in right section",
              className: "inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-300 hover:bg-[#232530] hover:text-white",
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", className: "h-3.5 w-3.5", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }),
                  /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("line", { x1: "15", y1: "4", x2: "15", y2: "20" })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { children: "Open" })
              ]
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
            "button",
            {
              type: "button",
              onClick: handleCopy,
              title: "Copy command and output",
              className: "cursor-pointer rounded p-1 text-slate-400 hover:bg-[#232530] hover:text-slate-200",
              children: copied ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "text-[10px] font-sans text-emerald-400", children: "Copied" }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "1.8", className: "h-3.5 w-3.5", children: [
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("rect", { x: "9", y: "9", width: "13", height: "13", rx: "2" }),
                /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" })
              ] })
            }
          )
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("pre", { className: "max-h-64 overflow-auto px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre-wrap", children: node.outputPreview || (active ? "Running command..." : "No output captured.") })
    ] })
  ] });
}

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/src/ToolRow.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function CacheBadge({ mode, cachedRange }) {
  if (!mode || mode === "fresh") return null;
  const isDelta = mode === "delta";
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
      className: "shrink-0 font-mono",
      children: isDelta ? "+extra" : "cached"
    }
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
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
    return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("details", { open: true, className: `ostro-subfiles ${colorClass}`, children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center gap-1.5 leading-relaxed select-none hover:text-slate-200", children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}`, children: node.verb || "Analyzed" }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `font-medium ${active ? "ostro-text-highlighter" : "text-slate-200"}`, children: node.target || `${node.subFiles.length} files` }),
        cachedCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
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
            className: "shrink-0 font-mono",
            children: [
              cachedCount,
              "/",
              node.subFiles.length,
              " cached"
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(Chevron, {})
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
          },
          children: node.subFiles.map((sf, idx) => {
            const sfBadge = sf.ext ? EXT_BADGES[sf.ext] : void 0;
            const sfOk = sf.ok !== false;
            const sfContent = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
              sfBadge && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `shrink-0 font-mono text-[10px] font-bold ${sfBadge.cls}`, children: sfBadge.label }),
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `truncate font-medium ${sfOk ? "text-slate-200" : "text-rose-400/80"}`, children: sf.target || sf.relativePath }),
              sf.lineRange && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "shrink-0 font-mono text-[10px] text-slate-400", children: sf.lineRange }),
              !sfOk && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "shrink-0 font-mono text-[9.5px] text-rose-400/80", children: "(not found)" }),
              sfOk && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CacheBadge, { mode: sf.cacheMode, cachedRange: sf.cachedRange })
            ] });
            return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: "flex items-center gap-1.5 text-[11.5px] leading-relaxed text-slate-400", children: [
              /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "shrink-0 text-slate-500", children: "Analyzed" }),
              sfOk && executePluginCommand ? /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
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
                  className: "inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline",
                  children: sfContent
                }
              ) : /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "inline-flex min-w-0 max-w-full items-center gap-1.5", children: sfContent })
            ] }, `${sf.relativePath}-${idx}`);
          })
        }
      )
    ] });
  }
  const canOpenReadOnly = node.groupKey === "analyze" || node.groupKey === "edit" || node.groupKey === "explore" || node.groupKey === "browser";
  const hasDiffStats = typeof node.added === "number" && node.added > 0 || typeof node.removed === "number" && node.removed > 0;
  const fileLabel = /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    badge && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `shrink-0 font-mono text-[10px] font-bold ${badge.cls}`, children: badge.label }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `truncate font-medium ${active ? "ostro-text-highlighter" : "text-slate-200"}`, children: node.target || node.summary }),
    node.lineRange && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "shrink-0 font-mono text-[10px] text-slate-400", children: node.lineRange }),
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(CacheBadge, { mode: node.cacheMode, cachedRange: node.cachedRange })
  ] });
  const diffLabel = hasDiffStats ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
    typeof node.added === "number" && node.added > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "shrink-0 font-mono text-[10px] text-emerald-400", children: [
      "+",
      node.added
    ] }),
    typeof node.removed === "number" && node.removed > 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "shrink-0 font-mono text-[10px] text-rose-400", children: [
      "-",
      node.removed
    ] })
  ] }) : null;
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: `flex items-center gap-1.5 leading-relaxed ${colorClass}`, children: [
    /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: `shrink-0 ${active ? "ostro-text-highlighter" : ""}`, children: node.verb || "Step" }),
    canOpenReadOnly && executePluginCommand ? /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(import_jsx_runtime3.Fragment, { children: [
      /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          onClick: (ev) => openViewer(ev, false),
          title: "Click to view file",
          className: "inline-flex min-w-0 max-w-full cursor-pointer items-center gap-1.5 text-left hover:text-white hover:underline",
          children: fileLabel
        }
      ),
      diffLabel && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
        "button",
        {
          type: "button",
          "data-diff-trigger": "true",
          onClick: (ev) => openViewer(ev, true),
          title: "Click to view diff",
          className: "inline-flex shrink-0 cursor-pointer items-center gap-1 rounded px-1 py-0.5 font-mono text-[10px] hover:bg-white/10",
          children: diffLabel
        }
      )
    ] }) : /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("span", { className: "inline-flex min-w-0 max-w-full items-center gap-1.5", children: [
      fileLabel,
      diffLabel
    ] })
  ] });
}

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/src/ActivityBranches.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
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
      return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "truncate max-w-[520px] text-[11px] leading-relaxed text-slate-300", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ostro-text-highlighter", children: group.liveResponse }) });
    }
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "text-[11px]", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ostro-text-highlighter", children: "Thinking..." }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { open: true, className: "ostro-group", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: grpBusy ? "ostro-group-label ostro-text-highlighter" : "text-slate-300", children: group.summary || "Thinking & planning" }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Chevron, {})
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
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
        },
        children: [
          tools.map((n) => {
            if (n.nodeType === "thought" || n.nodeType === "message") {
              return null;
            }
            return /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
              ToolRow,
              {
                node: n,
                active: busyToolIds.has(n.id),
                workspacePath,
                executePluginCommand,
                onSelectNode
              },
              n.id
            );
          }),
          grpBusy && group.liveResponse && !hasRunningLeaf && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "truncate max-w-[520px] pt-0.5 text-[11px] leading-relaxed text-slate-300", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ostro-text-highlighter", children: group.liveResponse }) }),
          grpBusy && !hasRunningLeaf && !group.liveResponse && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "pt-0.5 text-[11px]", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ostro-text-highlighter", children: "Thinking..." }) })
        ]
      }
    )
  ] });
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
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("details", { open: true, className: "ostro-worker", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
        "span",
        {
          className: wBusy ? "ostro-worker-label ostro-text-highlighter" : worker.status === "error" ? "text-rose-400" : worker.status === "canceled" ? "text-amber-300/90" : "text-sky-300/90",
          children: worker.summary
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ml-1.5 text-[10px] text-slate-500", children: wDuration }),
      (wGroups.length > 0 || childWorkers.length > 0 || wBusy) && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(Chevron, {})
    ] }),
    wGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1", children: wGroups.map((g) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      ActionGroupBranch,
      {
        group: g,
        tools: toolsByGroup.get(g.id) ?? [],
        busyToolIds,
        workspacePath,
        executePluginCommand,
        onSelectNode
      },
      g.id
    )) }),
    wGroups.length === 0 && childWorkers.length === 0 && wBusy && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10 }, className: "text-[11px]", children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: "ostro-text-highlighter", children: "Thinking..." }) }),
    childWorkers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1.5", children: childWorkers.map((cw) => /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
      WorkerBranch,
      {
        worker: cw,
        workersByParent,
        groupsByParent,
        toolsByGroup,
        busyToolIds,
        workspacePath,
        executePluginCommand,
        onSelectNode
      },
      cw.id
    )) })
  ] });
}

// ../../Nodejs/OstroCoworkRegistries/plugins/agent-activity-plugin/ui.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var slot = "chat.tree";
function AgentActivityTree({
  nodes: directNodes,
  slotPayload,
  workspacePath,
  executePluginCommand,
  onSelectNode
}) {
  const nodes = Array.isArray(slotPayload?.nodes) ? slotPayload.nodes : Array.isArray(directNodes) ? directNodes : [];
  const [treeOpen, setTreeOpen] = (0, import_react3.useState)(() => nodes.some(isBusy));
  (0, import_react3.useEffect)(() => {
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
    return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "space-y-2 py-1 text-[12px] text-slate-400", children: rootGroupsAndInterims.map((item) => {
      if (item.nodeType === "interim") {
        return /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "py-0.5 text-[12px] leading-relaxed text-slate-200", children: item.summary }, item.id);
      }
      const tools = toolsByGroup.get(item.id) ?? [];
      const grpRunning = isBusy(item) || tools.some(isBusy);
      if (!grpRunning && tools.length === 0) return null;
      const grpCanceled = !grpRunning && (item.status === "canceled" || tools.some((t) => t.status === "canceled"));
      const minS = tools.reduce((acc, t) => Math.min(acc, t.startedAt || acc), item.startedAt || Date.now());
      const maxE = tools.reduce((acc, t) => Math.max(acc, t.completedAt || Date.now()), item.completedAt || minS);
      const dur = formatDuration(minS, grpRunning ? clockNow : maxE, grpRunning);
      return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
        "details",
        {
          open: treeOpen,
          onToggle: (e) => setTreeOpen(e.currentTarget.open),
          className: "ostro-tree",
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
                "span",
                {
                  className: grpRunning ? "ostro-parent-label ostro-text-highlighter" : grpCanceled ? "text-amber-300" : "text-slate-400",
                  children: grpRunning ? `Working... ${dur}` : grpCanceled ? `Stopped (${dur}) \xB7 Canceled` : `Worked for ${dur}`
                }
              ),
              (tools.length > 0 || grpRunning) && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Chevron, {})
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              ActionGroupBranch,
              {
                group: item,
                tools,
                busyToolIds,
                workspacePath,
                executePluginCommand,
                onSelectNode
              }
            ) })
          ]
        },
        item.id
      );
    }) });
  }
  const running = nodes.some(isBusy);
  const canceled = !running && nodes.some((n) => n.status === "canceled");
  const minStart = nodes.reduce((acc, n) => Math.min(acc, n.startedAt || acc), Date.now());
  const maxEnd = nodes.reduce((acc, n) => Math.max(acc, n.completedAt || Date.now()), minStart);
  const durationText = formatDuration(minStart, running ? clockNow : maxEnd, running);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
    "details",
    {
      open: treeOpen,
      onToggle: (e) => setTreeOpen(e.currentTarget.open),
      className: "ostro-tree py-1 text-[12px] text-slate-400",
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none", children: [
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
            "span",
            {
              className: running ? "ostro-parent-label ostro-text-highlighter" : canceled ? "text-amber-300" : "text-slate-400",
              children: running ? `Working... ${durationText}` : canceled ? `Stopped (${durationText}) \xB7 Canceled` : `Worked for ${durationText}`
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Chevron, {})
        ] }),
        stages.map((stage) => {
          const workers = workersByParent.get(stage.id) ?? [];
          const directGroups = groupsByParent.get(stage.id) ?? [];
          const stageBusy = isBusy(stage) || workers.some(isBusy) || directGroups.some((g) => isBusy(g) || (toolsByGroup.get(g.id) ?? []).some(isBusy));
          const isSkipped = !stageBusy && directGroups.length === 0 && workers.length === 0 && stage.status === "skipped";
          if (isSkipped) {
            return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)(
              "div",
              {
                className: "ostro-stage flex items-center gap-2 text-[11.5px]",
                style: { marginTop: 5, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.12)" },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "text-slate-500", children: stage.summary }),
                  /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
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
                      className: "font-mono",
                      children: "skipped"
                    }
                  )
                ]
              },
              stage.id
            );
          }
          const stageEnd = stageBusy ? clockNow : stage.completedAt || stage.startedAt;
          const stageDur = formatDuration(stage.startedAt, stageEnd, stageBusy);
          return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("details", { open: true, className: "ostro-stage", style: { marginTop: 6, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, children: [
            /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("summary", { className: "inline-flex w-fit cursor-pointer list-none items-center select-none hover:text-slate-200", children: [
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: stageBusy ? "ostro-stage-label ostro-text-highlighter" : "text-slate-200 font-medium", children: stage.summary }),
              /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ml-2 font-mono text-[11px] text-slate-500", children: stageDur }),
              (directGroups.length > 0 || workers.length > 0 || stageBusy) && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Chevron, {})
            ] }),
            directGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1", children: directGroups.map((g) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              ActionGroupBranch,
              {
                group: g,
                tools: toolsByGroup.get(g.id) ?? [],
                busyToolIds,
                workspacePath,
                executePluginCommand,
                onSelectNode
              },
              g.id
            )) }),
            workers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10, borderLeft: "1px solid rgba(148,163,184,0.16)" }, className: "space-y-1.5", children: workers.map((w) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
              WorkerBranch,
              {
                worker: w,
                workersByParent,
                groupsByParent,
                toolsByGroup,
                busyToolIds,
                workspacePath,
                executePluginCommand,
                onSelectNode
              },
              w.id
            )) }),
            directGroups.length === 0 && workers.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { style: { marginTop: 4, marginLeft: 14, paddingLeft: 10 }, className: "text-[11px] text-slate-500", children: stageBusy ? /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: "ostro-text-highlighter", children: "Thinking..." }) : stage.status })
          ] }, stage.id);
        })
      ]
    }
  );
}
