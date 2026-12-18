---
id: "20261218-151837-workspace-ownership"
type: lesson
status: proposed
scope: ["lib/auth.ts", "lib/data/", "prisma/"]
recorded_at: "2026-12-18T15:18:37+07:00"
verified_at_commit: "04fcfd595cee11004af3f261f43300f1bcac2c5e"
working_tree: "At survey start (later committed in e526a34): AGENTS.md modified, memory/ and six local skill directories untracked (see memory/project.md)"
evidence: ["lib/auth.ts", "lib/data/chats.ts", "prisma/migrations/20261203120000_teams/migration.sql", "prompts/19-teams.md"]
supersedes: null
accepted_by: null
---

# Distinguish the workspace that owns a chat from its author

## Context and scope

Reviews of team chat access should cover both access across workspaces and access by two members of the same team.

## Evidence

In the code reviewed, requireWorkspace reads orgId or userId from the session. getChat filters by workspaceId and chat ID. The teams migration retains userId as the author. Plan 19 describes sharing chats within teams.

## Limits and contrary evidence

AGENTS.md still requires filtering by userId and excludes Teams from v1. npm run check:auth passed, but it only checks the initial function call. Live Clerk sessions and database behavior have not been tested.

## When to recheck

Revisit this finding when the Teams scope, schema, session handling or authorization rules change. This proposal does not change project instructions.
