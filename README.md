# Agent Activity & Tree Tracker (`agent-activity-plugin`)

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg)](./package.json)
[![Version: v1.0.0](https://img.shields.io/badge/Version-v1.0.0-brightgreen.svg)](./CHANGELOG.md)
[![Type: plugins](https://img.shields.io/badge/Type-plugins-purple.svg)](./package.json)
[![Category: Execution Tracking](https://img.shields.io/badge/Category-Execution%20Tracking-informational.svg)](./package.json)
[![Marketplace](https://img.shields.io/badge/Marketplace-Ostro%20Cowork-orange.svg)](https://marketplace.ostrojs.com/plugins/agent-activity-plugin)
[![Team: @OstroCowork/plugins](https://img.shields.io/badge/Team-%40OstroCowork%2Fplugins-181717.svg?logo=github)](https://github.com/orgs/OstroCowork/teams/plugins)

> Antigravity plain & SDLC execution tree with click-to-open File Editor & Terminal viewers.

---

## Overview & Features

`agent-activity-plugin` is a system-locked official Ostro Cowork plugin (`audience: "system_only"`, `publisherTier: "official_default"`, `removable: false`, `isSystem: true`) that listens to live AI loop and conversation hydration events, builds structured hierarchical execution trees in memory, and renders collapsible activity trees in the chat UI.

### Real Features (from Source)
- **Dual-Mode Tree Rendering (`ui.tsx`)**:
  - **Mode A (Plain / No-Stage Tree)**: Groups actions (`Explored`, `Searched`, `Analyzed`, `Edited`, `Created`, `Ran`, `Queried`, `Loaded Skill`, `Connected MCP`, `Browser`, `Plugin`) under collapsible `"Working... <dur>"` / `"Worked for <dur>"` / `"Stopped (<dur>) · Canceled"` headers with inline interim responses.
  - **Mode B (SDLC / Multi-Stage Orchestrator Tree)**: Renders top-level stages (`stage`), nested parallel/child worker lanes (`worker`), action groups (`group`), transient thoughts/messages (`thought`, `message`), and tool leaves (`tool`).
- **Live Streaming & History Hydration**:
  - Subscribes to `ai.loop.started`, `ai.loop.thinking`, `ai.loop.turn`, `ai.loop.worker.started`, `ai.loop.worker.finished`, `ai.loop.tool.started`, `ai.loop.tool.finished`, `ai.loop.completed`, `ai.loop.error`, `ai.loop.aborted`, `conversation.history.loaded`, and `conversation.compacted`.
  - Reconstructs persisted trees from `activities` and `fileActivities` via `HistoryHydrator.js` while preserving active live runs.
- **Interactive Node Inspection (`agent-activity.openNode`)**:
  - File rows (`analyze`, `edit`, `explore`) open `readonly-editor.openFile` (with fallback to `file-viewer.openFile`) including `lineRange`, `mode`, `editTarget`, `editReplacement`, `diffText`, and `+added`/`-removed` click targets.
  - Shell command rows render an inline expandable terminal card (`CommandExpandableCard.tsx`) with prompt CWD formatting, output preview (up to 4,000 chars), copy button, and `"Open"` button dispatching `terminal-viewer.openCommand`.
  - Browser tool rows dispatch `shared-browser.open`.
- **Live Shimmer & Wall-Clock Timer (`treeHelpers.tsx`)**: Injects `#ostro-plugin-shimmer-style` CSS animations and runs a 1-second interval clock (`useSecondClock`) only while nodes are active.

---

## Architecture & Files

| File | Purpose |
| :--- | :--- |
| [`package.json`](./package.json) | Manifest declaring `system_only` governance, `coreTools` & sibling plugin dependencies (`readonly-file-editor-plugin`, `file-editor-viewer-plugin`, `terminal-viewer-plugin`), pipelines, commands, and permissions. |
| [`extension.js`](./extension.js) | Plugin entrypoint registering `agent-activity.getTree` & `agent-activity.openNode` and subscribing to `ai.loop.*` / `conversation.*` events to emit `plugin.slot.updated` on `chat.tree`. |
| [`ui.tsx`](./ui.tsx) | React `chat.tree` slot entrypoint (`AgentActivityTree`) rendering Mode A plain trees and Mode B multi-stage trees. |
| [`ui.js`](./ui.js) | Compiled CommonJS UI bundle loaded by the renderer. |
| [`src/AgentTreeStore.js`](./src/AgentTreeStore.js) | In-memory run/node store (`AgentTreeStore`), tool metadata classifier (`describeTool`), dynamic group summary generator (`buildDynamicGroupSummary`), and stdout/stderr extractor (`extractOutputPreview`). |
| [`src/HistoryHydrator.js`](./src/HistoryHydrator.js) | Hydrates persisted `stage`, `worker`, and `tool` activities plus `fileActivities` diff metadata on `conversation.history.loaded`. |
| [`src/ActivityBranches.tsx`](./src/ActivityBranches.tsx) | Recursive branch components (`ActionGroupBranch`, `WorkerBranch`) rendering collapsible groups, thoughts, interim messages, and nested workers. |
| [`src/ToolRow.tsx`](./src/ToolRow.tsx) | Renders individual tool leaves with extension badges, clickable file labels, `+N` / `-N` diff triggers, or `CommandExpandableCard`. |
| [`src/CommandExpandableCard.tsx`](./src/CommandExpandableCard.tsx) | Expandable inline shell command card with copy-to-clipboard and right-pane Terminal Viewer open trigger. |
| [`src/treeHelpers.tsx`](./src/treeHelpers.tsx) | `TreeNode` interface, `EXT_BADGES`, shimmer CSS injector (`ensureShimmerStyle`), `useSecondClock`, `formatDuration`, `formatPromptCwd`, and `summarizeCommand`. |
| [`README.md`](./README.md) | Plugin documentation. |
| [`CHANGELOG.md`](./CHANGELOG.md) | Version `1.0.0` baseline changelog. |

---

## Contributed Slots, Settings Menu & Commands

| Contribution Type | Identifier / Slot | Details |
| :--- | :--- | :--- |
| **UI Slot (`ui.tsx`)** | `chat.tree` | `AgentActivityTree` — renders execution trees per message (`slotPayload.nodes` or `nodes`). |
| **Tray (`contributes.tray`)** | `true` | Declared in `package.json` (`tray: true`); no `app.tray` UI slot is defined in `ui.tsx`. |
| **Settings Menu** | *None* | No `settingsMenu` entry contributed. |
| **Pipelines** | `chat.tree.render`, `agent.communicate` | Declared in `contributes.pipelines`. |
| **Command** | `agent-activity.getTree` | `(key) => TreeNode[]` — returns current in-memory nodes for a run key (default `'default'`). |
| **Command** | `agent-activity.openNode` | `(node) => Promise<unknown>` — routes clicks to `shared-browser.open`, `terminal-viewer.openCommand`, or `readonly-editor.openFile` / `file-viewer.openFile`. |

---

## Permissions & Database Schema

- **Permissions (`package.json`)**: `ui.tree`, `ui.drawer`
- **Governance**: `audience: "system_only"`, `publisherTier: "official_default"`, `trustStatus: "verified_official"`, `removable: false`, `isSystem: true`
- **Engines & OS**: `ostroCowork: "^5.0.0"` · `darwin`, `win32`, `linux`
- **Database Schema**: None. This plugin does not define a `migrations/` directory; it maintains transient run trees in `AgentTreeStore` and hydrates historical trees from host `conversation.history.loaded` payloads.

---

## Configuration

This plugin does not declare a `settingsSchema` in `package.json`.

---

## Installation & Copyright

Install via Ostro Cowork deep link:

```text
ostro-cowork://install?type=plugins&slug=agent-activity-plugin&repo=https://github.com/OstroCowork/agent-activity-plugin
```

- **Marketplace**: [https://marketplace.ostrojs.com/plugins/agent-activity-plugin](https://marketplace.ostrojs.com/plugins/agent-activity-plugin)
- **Repository**: [https://github.com/OstroCowork/agent-activity-plugin](https://github.com/OstroCowork/agent-activity-plugin)

Copyright © 2026 Amar Kumar Singh (OstroJS / Ostro Cowork) — Apache-2.0
