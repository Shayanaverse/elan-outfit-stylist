---
name: Styling selfie privacy
description: User-required limits on complexion and face-shape helper photos.
---

The complexion and face-shape helpers may use a selfie only for the requested styling analysis. Never save it to the wardrobe or profile. Delete temporary copies immediately after analysis, including errors or cancellation, without deleting the original library photo.

**Why:** The user explicitly requested immediate deletion and no photo storage.

**How to apply:** Keep photo bytes out of persisted app state, request caches, server logs, and server storage. Only accepted tone, undertone, or face-shape values may be retained. Request no AI response storage, and do not promise anything about external-provider retention that the app cannot control.
