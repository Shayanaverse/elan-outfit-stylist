---
name: API generation with a running preview
description: Preserve imported modules while regenerating the shared API client.
---

Do not remove the shared API client's output tree while the mobile preview is running. Regeneration must keep imported modules available.

**Why:** Metro watches the shared source directly. Briefly missing generated modules caused resolution failures followed by stale Fast Refresh hook errors, even though dependencies resolved to a single React instance.

**How to apply:** Preserve live modules during generation. If generated files are intentionally retired, remove stale outputs in a controlled maintenance step rather than clearing the whole tree during normal regeneration.
