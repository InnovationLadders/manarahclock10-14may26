# Project memory

## Product intent & audience

- Digital mosque display application (شاشات المساجد) — background images, prayer times, and related content.
- Primary users: mosque admins who upload/manage backgrounds; display screens run unattended in mosques.
- Super-admin panel manages all mosque accounts: list, edit, delete mosque records and settings.
- Offline resilience is critical: screens must keep showing content during internet outages.
- Prayer times display has two layouts: portrait table (name, adhan, iqamah columns) and landscape strip (six columns including sunrise/الشروق); Friday shows "الجمعة" instead of "الظهر".
- Post-prayer adhkar (دعاء بعد الصلاة) screen is being converted from text display to a full-screen image per orientation: default bundled images (portrait + landscape), with each mosque able to upload its own replacement images from its account settings.
- No Ramadan-specific features yet; only Hijri date shows the month name automatically. Ramadan features (imsak/suhour alerts, Ramadan mode, decorations, tarawih times, countdown) discussed — interest confirmed, scope undecided.

## Brand personality & voice

- Communication in Arabic; user-facing messages remain Arabic.
- Helpful, practical, diagnostic tone; plans end with an instruction to switch to "Build" mode and execute.

## Visual design & UX direction

- Supports portrait (عمودية) and landscape (أفقية) orientations; default assets exist for each, including new default post-prayer adhkar images.
- Adhkar image shown full-screen preserving aspect ratio, no distortion/cropping; auto-fallback to default image if custom image fails to load — never a blank/error screen.
- Settings will add a "صور أذكار ما بعد الصلاة" section: separate preview per orientation, independent upload/replace per orientation, reset-to-default option per orientation. Kept separate from general background settings to avoid accidental changes.
- Next-prayer highlighting (shipped): highlight the **next** prayer, not the current one. Distinct configurable color ("لون تمييز الصلاة التالية", default light gold/ذهبي فاتح) plus light row background (portrait) / column highlight (landscape). Color+background only — user explicitly declined animations.
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete with confirmation dialog naming the mosque. Admin UI responsive for phone and computer.

## Decisions, constraints & rationale

- Adhkar-image change scope: only the post-prayer adhkar screen and its settings; prayer screen during prayer, other adhkar screens, prayer times, general backgrounds, ads untouched. Display duration/timing unchanged. Old adhkar text no longer displayed, but existing settings preserved (merge, no data loss).
- Adhkar images stored per-mosque account (no cross-mosque visibility), images only (no video), type/size validated before upload, local cached copy for offline use with bundled default as permanent fallback; screen updates automatically after save.
- Next-prayer highlight rules (user-confirmed): sunrise (الشروق) always skipped; color+background only; highlight persists through the prayer's period (moot — screen switches to prayer/adhkar mode). Window = iqamah time + configured prayer duration; uses device time (works offline, respects time adjustments). No calculation available → normal render, no error.
- Settings merge mechanism gives existing mosques new defaults (highlight color, default adhkar images) without losing saved settings.
- Backend: Firebase Storage for uploads; Supabase available as alternative (unconfirmed migration). Mosque data in Firebase currently.
- Admin-only permissions enforced at database rule level; changing mosque login (email/password) requires secure server-side step.
- Deleting a mosque removes record, display settings, uploaded backgrounds, and revokes login access.
- Known background-caching bug: local copy saved only after successful online load; fails if internet drops first. Workaround (two default backgrounds) not fully implemented. Background identity keyed by filename only — stale local copies persist when image content changes.
- Tarawih times not computable automatically — would need per-mosque manual entry.

## Open questions & assumptions

- Adhkar image plan (pending user answers): keep or remove the old adhkar text edit box as fallback? Is a reset-to-default button wanted (plan assumes yes)? Upload size cap (e.g., 5 MB)?
- Assumption: highlight color default satisfies all mosques without per-mosque tuning beyond the settings option.
- Keep Firebase or migrate to Supabase (storage and auth)?
- Which settings can admin edit: name/location only, or also login email, password, display settings (madhab, backgrounds)?
- Deletion: remove immediately or archive for restoration?
- Display environment: fixed browser or installed app? Required offline duration?
- Do old background URLs still resolve, or deleted/expired? Are default backgrounds registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?