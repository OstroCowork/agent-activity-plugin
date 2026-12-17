# Changelog

## 1.0.0
- Initial baseline release of `agent-activity-plugin` (`Agent Activity & Tree Tracker`).
- Tracks `ai.loop.*`, `conversation.history.loaded`, and `conversation.compacted` lifecycle events in `AgentTreeStore` and hydrates persisted execution history via `HistoryHydrator`.
- Renders plain (`Mode A`) and multi-stage SDLC orchestrator (`Mode B`) execution trees on the `chat.tree` UI slot with expandable command cards, clickable file/diff pills, and `agent-activity.getTree` / `agent-activity.openNode` commands.
