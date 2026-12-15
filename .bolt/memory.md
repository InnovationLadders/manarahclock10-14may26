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
- Shipped: default screen type is "مواقيت" and default orientation is portrait (طولي); applies to mosques without saved choices; explicit selections preserved.
- Shipped font scaling: main clock/time ×1.5; Hijri + Gregorian dates ×1.4; full prayer-times table ×1.4 in portrait with reduced row spacing so it fits.
- Shipped: Amiri Quran (أميري القرآني) and Baloo Bhaijaan fonts registered in settings font pickers. Shipped: **Amiri is now the default font for all main-display components** (mosque name, clock, dates, prayer names/times, ads, duas); mosques with saved font choices keep theirs.
- Shipped: default ad color is dark yellow/ذهبي داكن (title + text) for mosques without saved colors.
- Shipped: menu + logo group moved to top-right corner, permanently visible; menu opens via Manara logo click, menu button (below logo), or double-tap anywhere on screen; closes on outside click or selection. Menu items: الإعدادات، ملء الشاشة، ضبط الوقت، العودة للرئيسية. Duplicate in-display logo removed (single clickable logo).
- Adhkar image shown full-screen preserving aspect ratio; auto-fallback to default image on load failure — never blank/error.
- Settings has "صور أذكار ما بعد الصلاة" section: separate preview + replace per orientation; no delete/reset — new upload replaces previous; default as fallback.
- Next-prayer highlighting (shipped): highlight the **next** prayer, distinct configurable color ("لون تمييز الصلاة التالية", default light gold/ذهبي فاتح) plus light row/column highlight. Color+background only — user explicitly declined animations.
- Sunrise (الشروق) iqamah delay field hidden/locked in "تأخير الإقامة" settings (fixed at 0).
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete with confirmation dialog naming the mosque; admin UI responsive.

## Decisions, constraints & rationale

- Sunrise is not a prayer — it marks the end of Fajr (user-stated). Planned: default sunrise iqamah delay 10→0 minutes; forced rule keeps sunrise delay at 0 even for mosques saved with 10 (other saved values untouched), so sunrise adhan/iqamah render identical.
- Adhkar-image feature (shipped): text edit box hidden from settings; text preserved internally (merge, no data loss); images only (video rejected), 5 MB cap with clear error, local cached copy after upload for offline use, bundled default as permanent fallback, screen auto-updates after save.
- Settings merge mechanism gives existing mosques new defaults (highlight color, adhkar images, screen type/orientation, Amiri font, ad color, sunrise delay rule) without losing saved settings — saved fonts/colors intentionally preserved over new defaults.
- Next-prayer highlight rules (user-confirmed): sunrise always skipped; uses device time (offline-capable); window = iqamah time + configured prayer duration; no calculation → normal render, no error.
- Backend: Firebase Storage for uploads; Supabase available as alternative (unconfirmed migration). Mosque data in Firebase currently.
- Admin-only permissions enforced at database rule level; changing mosque login (email/password) requires secure server-side step.
- Deleting a mosque removes record, display settings, uploaded backgrounds, and revokes login access.
- Known background-caching bug: local copy saved only after successful online load; fails if internet drops first. Workaround (two default backgrounds) not fully implemented. Background identity keyed by filename only — stale local copies persist when image content changes.
- Tarawih times not computable automatically — would need per-mosque manual entry.

## Open questions & assumptions

- Assumption: highlight color default satisfies all mosques without per-mosque tuning beyond the settings option.
- Keep Firebase or migrate to Supabase (storage and auth)?
- Which settings can admin edit: name/location only, or also login email, password, display settings?
- Deletion: remove immediately or archive for restoration?
- Display environment: fixed browser or installed app? Required offline duration?
- Do old background URLs still resolve, or deleted/expired? Are default backgrounds and adhkar images registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?
- Font scaling ×1.4–1.5 assumes content still fits on typical mosque screens; verify on short/small portrait displays.
- Amiri-as-default assumes legibility at distance on mosque screens; verify readability in situ.