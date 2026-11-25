---
name: Preview service readiness
description: Distinguish stale serving processes from healthy managed preview services.
---

A working HTTP response alone does not prove the managed preview is healthy. A stale server can still answer while a newly started workflow fails with an occupied port or waits at Expo's interactive port-switch prompt.

**Why:** The browser preview showed the external artifact-error page while direct browser checks succeeded against older server processes. The managed API had a port conflict and a duplicate Expo process was waiting for a different port.

**How to apply:** Correlate the current workflow logs with active listeners. Stop the managed services, remove only confirmed stale copies, and restart the existing managed workflows. Do not change app UI or dependencies to fix this service-level failure.
