# Project memory

## Product intent & audience

- Digital mosque display application (شاشات المساجد) — background images, prayer times, and related content.
- Primary users: mosque admins who upload/manage backgrounds; display screens run unattended in mosques.
- Super-admin panel manages all mosque accounts: list, edit, delete mosque records and settings.
- Offline resilience is critical: screens must keep showing backgrounds during internet outages.
- No Ramadan-specific features yet; only Hijri date shows the month name automatically. Ramadan features (imsak/suhour alerts, Ramadan mode, decorations, tarawih times, countdown) discussed — interest confirmed, scope undecided.
- Prayer times display has two layouts: portrait table (name, adhan, iqamah columns) and landscape strip (six columns including sunrise/الشروق); Friday shows "الجمعة" instead of "الظهر".

## Brand personality & voice

- Communication in Arabic; user-facing messages remain Arabic.
- Helpful, practical, diagnostic tone when reporting issues/plans; plans end with an instruction to switch to "Build" mode and execute.

## Visual design & UX direction

- Supports portrait (عمودية) and landscape (أفقية) orientations; default backgrounds exist for each.
- Background card UI in settings; empty/broken cards shown as failure state.
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete buttons per card with confirmation dialog naming the mosque.
- Admin UI used on phone and computer — responsive layout required.
- All prayers currently rendered identically with no highlighting (agreed gap).
- Planned: highlight the current prayer (from entry of its time until the next) via distinct color for name/adhan/iqamah, light background or side bar in portrait, similar treatment in landscape, optional small indicator (pulsing dot/arrow); settings option for a dedicated highlight color; sunrise exclusion under discussion.

## Decisions, constraints & rationale

- Backend: Firebase Storage for background uploads; Supabase available as alternative (unconfirmed migration). Mosque data in Firebase currently.
- Admin-only permissions enforced at database rule level for edit/delete.
- Changing mosque login (email/password) requires secure server-side step — cannot be done client-side.
- Deleting a mosque removes record, display settings, uploaded backgrounds, and revokes login access.
- Local caching (current, buggy): saves local copy only after successful online load — fails if internet drops before save.
- Workaround: two default backgrounds for stable display with/without internet — not fully implemented.
- Background identity keyed by filename only; stale local copies persist when image content changes.
- Current-prayer detection will use device time already used by the app, so it works online and offline.
- Tarawih times not computable automatically — would need per-mosque manual entry if implemented.

## Open questions & assumptions

- Highlight style preference: color change only, row background, or animated indicator? Adjustable via settings or fixed automatic color? Should sunrise (الشروق) be highlighted or excluded?
- Keep Firebase or migrate to Supabase (storage and auth)?
- Which settings can admin edit: name/location only, or also login email, password, display settings (madhab, backgrounds)?
- Deletion: remove immediately or archive for restoration?
- Display environment: fixed browser or installed app? Required offline duration?
- Max upload size for weak devices (e.g., 5 MB)?
- Do old background URLs still resolve, or deleted/expired?
- Storage upload rules correctly configured for mosque accounts?
- Are default backgrounds registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?