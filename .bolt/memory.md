# Project memory

## Product intent & audience

- Digital mosque display application (شاشات المساجد) — background images, prayer times, and related content.
- Primary users: mosque admins who upload/manage backgrounds; display screens run unattended in mosques.
- Super-admin panel manages all mosque accounts: list, edit, delete mosque records and settings.
- Offline resilience is critical: screens must keep showing content during internet outages.
- Prayer times display has two layouts: portrait table (name, adhan, iqamah columns) and landscape strip (six columns including sunrise/الشروق); Friday shows "الجمعة" instead of "الظهر".
- Post-prayer adhkar (دعاء بعد الصلاة) screen is a full-screen image per orientation (shipped): default bundled images (portrait + landscape), each mosque can upload replacement images from its account settings.
- No Ramadan-specific features yet; only Hijri date shows the month name automatically. Ramadan features (imsak/suhour alerts, Ramadan mode, decorations, tarawih times, countdown) discussed — interest confirmed, scope undecided.

## Brand personality & voice

- Communication in Arabic; user-facing messages remain Arabic.
- Helpful, practical, diagnostic tone.

## Visual design & UX direction

- Supports portrait (عمودية) and landscape (أفقية) orientations; default assets exist for each, including default post-prayer adhkar images.
- Default screen type is now "مواقيت" (prayer times), not "دعوية"; default orientation is now portrait (طولي), not landscape. Applies to mosques without saved choices; explicit user selections are preserved.
- Prayer-times screen font scaling (planned/approved): main clock/time ×1.5; Hijri + Gregorian dates ×1.4 (both orientations); prayer/adhan/iqamah times ×1.4 in portrait table with reduced row spacing so the table still fits.
- New fonts to add (planned): Amiri Quran (أميري القرآني) and Baloo Bhaijaan — registered in the app and available in settings font pickers alongside existing fonts.
- Persistent menu button planned in top-left corner (always visible, not hover-dependent); opens menu: الإعدادات، ملء الشاشة، تغيير الوقت، plus a home/return button. Closes on outside click or selection. Coexists with existing hover-revealed controls; nothing removed.
- Adhkar image shown full-screen preserving aspect ratio, no distortion/cropping; auto-fallback to default image if custom image fails to load — never a blank/error screen.
- Settings has a "صور أذكار ما بعد الصلاة" section (shipped): separate preview and replace button per orientation; no delete/reset button — new upload replaces the previous image, default remains as fallback. Kept separate from general background settings.
- Next-prayer highlighting (shipped): highlight the **next** prayer, not the current one. Distinct configurable color ("لون تمييز الصلاة التالية", default light gold/ذهبي فاتح) plus light row background (portrait) / column highlight (landscape). Color+background only — user explicitly declined animations.
- Countdown screen (planned): shows only "الوقت المتبقي للأذان/للإقامة" and the timer (rectangular and circular styles), no prayer name, since the table highlight indicates the next prayer.
- Sunrise (الشروق) iqamah delay field hidden/locked in the "تأخير الإقامة" settings table since its value is fixed at 0.
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete with confirmation dialog naming the mosque. Admin UI responsive for phone and computer.

## Decisions, constraints & rationale

- Sunrise is not a prayer — it marks the end of Fajr (user-stated). Therefore (planned): default sunrise iqamah delay changed from 10 minutes to 0, a forced rule keeps sunrise delay at 0 even for mosques saved with 10 (without touching other saved prayers' values), so sunrise adhan and iqamah times render identical.
- Adhkar-image feature (shipped): text edit box hidden entirely from settings; text preserved internally in accounts (merge, no data loss). Display duration and transition timing unchanged; prayer screen, prayer times, ads, general backgrounds untouched.
- Adhkar images: stored per-mosque account, images only (video rejected), 5 MB cap with clear error, local cached copy after successful upload for offline use, bundled default as permanent fallback, screen auto-updates after save.
- Settings merge mechanism gives existing mosques new defaults (highlight color, default adhkar images, default screen type/orientation, sunrise delay rule) without losing saved settings.
- Next-prayer highlight rules (user-confirmed): sunrise always skipped as "next prayer"; highlight uses device time (works offline); window = iqamah time + configured prayer duration; no calculation available → normal render, no error.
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
- Do old background URLs still resolve, or deleted/expired? Are default backgrounds (and adhkar images) registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?
- Font scaling ×1.4–1.5 assumes content still fits on typical mosque screens; verify on short/small portrait displays.