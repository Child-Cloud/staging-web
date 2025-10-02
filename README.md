# ChildCloud Frontend
## Global Agent Rules
- Never add role-based hides without explicit approval.
- Prefer runtime checks over build-time flags when possible.
- Show `grep -n` results before editing.
- Provide a unified diff (git apply format) with only changed lines.
- After edits, show post-edit snippets proving the change.
- If unsure, stop and request exact file content.
- Do not invent files, types, or endpoints.
- Keep queries gated by the minimal necessary `enabled` conditions.
