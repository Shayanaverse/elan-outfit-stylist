---
name: Personalized wardrobe suggestions
description: Wardrobe-only recommendations and manual selection precedence.
---

Occasion suggestions must use only the user's uploaded wardrobe, respecting its occasion tags, and consider the saved body shape, skin tone/undertone, and face shape. Each suggested look needs a brief reason connecting visible clothing to a known profile trait; never invent an unknown trait.

**Why:** The user explicitly requested profile-based styling from her own clothes, not external or invented outfits.

**How to apply:** AI may rank eligible uploads and supply explanations, but output references must resolve back to actual wardrobe items. Use the supplied profile rather than inferring personal traits from outfit photos.

Explicit Add/Drop choices take precedence over AI defaults, including a selection emptied by dropping every outfit.

**Why:** The user requested continued manual control; background analysis must not restore a look she removed.

**How to apply:** Treat AI rankings as defaults only until the user makes an explicit selection. Refresh stale explanations when profile or wardrobe inputs change without replacing manual choices.
