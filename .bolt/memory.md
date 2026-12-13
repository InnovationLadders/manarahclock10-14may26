# Project memory

## Product intent & audience

- Digital mosque display application (شاشات المساجد) — background images, prayer times, and related content.
- Primary users: mosque admins who upload/manage backgrounds; display screens run unattended in mosques.
- Super-admin panel manages all mosque accounts: list, edit, delete mosque records and settings.
- Offline resilience is critical: screens must keep showing content during internet outages.
- Prayer times display has two layouts: portrait table (name, adhan, iqamah columns) and landscape strip (six columns including sunrise/الشروق); Friday shows "الجمعة" instead of "الظهر".
- Post-prayer adhkar (دعاء بعد الصلاة) screen is now a full-screen image per orientation (shipped): default bundled images (portrait + landscape), each mosque can upload replacement images from its account settings.
- No Ramadan-specific features yet; only Hijri date shows the month name automatically. Ramadan features (imsak/suhour alerts, Ramadan mode, decorations, tarawih times, countdown) discussed — interest confirmed, scope undecided.

## Brand personality & voice

- Communication in Arabic; user-facing messages remain Arabic.
- Helpful, practical, diagnostic tone.

## Visual design & UX direction

- Supports portrait (عمودية) and landscape (أفقية) orientations; default assets exist for each, including default post-prayer adhkar images.
- Adhkar image shown full-screen preserving aspect ratio, no distortion/cropping; auto-fallback to default image if custom image fails to load — never a blank/error screen.
- Settings has a "صور أذكار ما بعد الصلاة" section (shipped): separate preview per orientation, independent replace button per orientation; no delete/reset button — new upload simply replaces the previous image, default remains as fallback. Kept separate from general background settings.
- Next-prayer highlighting (shipped): highlight the **next** prayer, not the current one. Distinct configurable color ("لون تمييز الصلاة التالية", default light gold/ذهبي فاتح) plus light row background (portrait) / column highlight (landscape). Color+background only — user explicitly declined animations.
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete with confirmation dialog naming the mosque. Admin UI responsive for phone and computer.

## Decisions, constraints & rationale

- Adhkar-image feature (shipped): text edit box hidden entirely from settings; text no longer displayed but preserved internally in accounts (merge, no data loss). Display duration and transition timing unchanged; prayer screen, prayer times, ads, general backgrounds untouched.
- Adhkar images: stored per-mosque account (no cross-mosque visibility), images only (video/non-image files rejected), 5 MB size cap with clear error message, local cached copy saved after successful upload for offline use, bundled default as permanent fallback, screen updates automatically after save. Default images copied to a simple dedicated folder.
- Settings merge mechanism gives existing mosques new defaults (highlight color, default adhkar images) without losing saved settings.
- Next-prayer highlight rules (user-confirmed): sunrise (الشروق) always skipped; highlight uses device time (works offline); window = iqamah time + configured prayer duration; no calculation available → normal render, no error.
- Backend: Firebase Storage for uploads; Supabase available as alternative (unconfirmed migration). Mosque data in Firebase currently.
- Admin-only permissions enforced at database rule level; changing mosque login (email/password) requires secure server-side step.
- Deleting a mosque removes record, display settings, uploaded backgrounds, and revokes login access.
- Known background-caching bug: local copy saved only after successful online load; fails if internet drops first. Workaround (two default backgrounds) not fully implemented. Background identity keyed by filename only — stale local copies persist when image content changes.
- Tarawih times not computable automatically — would need per-mosque manual entry.

## Open questions & assumptions

- Assumption: highlight color default satisfies all mosques without per-mosque tuning beyond the settings option.
- Keep Firebase or migrate to Supabase (storage and auth)?
- Which settings can admin edit: name/location only, or also login email, password, display settings (madhab, backgrounds)?
- Deletion: remove immediately or archive for restoration?
- Display environment: fixed browser or installed app? Required offline duration?
- Do old background URLs still resolve, or deleted/expired? Are default backgrounds (and new adhkar images) registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?