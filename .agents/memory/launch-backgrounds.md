---
name: Launch backgrounds and custom Expo HTML
description: First-paint backgrounds and the Expo SDK 58 custom HTML document contract.
---

The launch background must match the splash before JavaScript runs, not only inside the React view.

**Why:** A forest-green React splash alone still allowed a white first-paint flash from the browser document or native launch surface.

**How to apply:** Keep browser document, native launch, native root, and animated splash backgrounds aligned when editing the opening sequence.

Expo SDK 58 custom HTML documents must forward the attributes and head/body nodes from `useServerDocumentContext`.

**Why:** Unlike older examples, omitting those nodes drops the client bootstrap scripts and React Native styles, leaving a static server-rendered page that never starts the splash animation.

**How to apply:** Preserve the server document context when customising HTML. Check that returned HTML still includes bootstrap script tags and native styles.
