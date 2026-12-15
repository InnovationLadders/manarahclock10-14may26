# Project memory

## Product intent & audience

- Digital mosque display application (شاشات المساجد) — background images, prayer times, and related content.
- Primary users: mosque admins who upload/manage backgrounds; display screens run unattended in mosques.
- Super-admin panel manages all mosque accounts: list, edit, delete mosque records and settings.
- Self-registration flow exists: "سجل مسجدك" page with a "بيانات الحساب" section for mosques to sign up themselves.
- Offline resilience is critical: screens must keep showing content during internet outages.
- Prayer times display has two layouts: portrait table (name, adhan, iqamah columns) and landscape strip (six columns including sunrise/الشروق); Friday shows "الجمعة" instead of "الظهر".
- Post-prayer adhkar screen is a full-screen image per orientation (shipped): default bundled images (portrait + landscape), each mosque can upload replacements from its account settings.
- No Ramadan-specific features yet; only Hijri date shows the month name automatically. Ramadan features (imsak/suhour alerts, Ramadan mode, decorations, tarawih times, countdown) discussed — interest confirmed, scope undecided.

## Brand personality & voice

- Communication in Arabic; user-facing messages remain Arabic.
- Helpful, practical, diagnostic tone.

## Visual design & UX direction

- Supports portrait (عمودية) and landscape (أفقية) orientations; default assets exist for each, including default post-prayer adhkar images.
- Shipped: default screen type is "مواقيت", default orientation is portrait (طولي); explicit selections preserved.
- Shipped font scaling: main clock/time ×1.5; Hijri + Gregorian dates ×1.4; full prayer-times table ×1.4 in portrait with reduced row spacing so it fits.
- Shipped fonts: Amiri Quran (أميري القرآني) and Baloo Bhaijaan registered in settings font pickers; Amiri is default for main-display components.
- Shipped: ad color default is dark yellow/ذهبي داكن (title + text).
- Shipped: logo + menu group moved inside the clock display area so they rotate with clock content on rotated screens. In portrait, logo/menu button ordered horizontally in actual coordinates so, after rotation, the menu button appears below the logo aligned with the text direction. Menu opens from the same text-aligned position.
- Menu items: الإعدادات، ملء الشاشة، ضبط الوقت، العودة للرئيسية. Logo/menu clicks don't count as double-tap; outside-click close preserved.
- Adhkar image shown full-screen preserving aspect ratio; auto-fallback to default image on load failure — never blank/error.
- Settings has "صور أذكار ما بعد الصلاة" section: separate preview + replace per orientation; no delete/reset — new upload replaces previous; default as fallback.
- Next-prayer highlighting (shipped): highlight the next prayer, configurable color ("لون تمييز الصلاة التالية", default light gold/ذهبي فاتح) plus light row/column highlight. Color+background only — user explicitly declined animations.
- Sunrise (الشروق) iqamah delay field hidden/locked in "تأخير الإقامة" settings (fixed at 0).
- Shipped email helper note: small, light-colored, subtle sentence under the email input, unified wording in admin mosque create form and "بيانات الحساب" of "سجل مسجدك": "تأكد من صحة البريد الإلكتروني — سيُستخدم لاسترجاع كلمة المرور."
- Mosque account cards in admin panel show name, email, city, creation date; Edit/Delete with confirmation dialog naming the mosque; admin UI responsive.

## Decisions, constraints & rationale

- **Prayer-time rounding (shipped):** app rounds seconds UP to the nearest minute in the single shared `formatTime` function. Covers both layouts, countdown, current-prayer screen. Fajr/sunrise unchanged.
- **+1 minute safety margin (DECIDED & SHIPPED):** user chose option 1 — automatic +1 minute added to Dhuhr, Asr, Maghrib, and Isha for ALL mosques (current and new) via a new "apply once" forced-defaults flag, matching the reference site (Saudi/Umm al-Qura pattern). Fajr and Sunrise remain as computed. After one-time application, per-mosque manual overrides via "تعديل الأوقات" are respected and the minute is not re-imposed. Applied through the same safe merge mechanism (no settings loss). Implemented and build succeeded.
- **Forced defaults "apply once" (shipped):** Amiri font, dark-yellow ad color, and the +1 minute margin are applied to ALL existing mosques on first run after the update (per-mosque flags), after which user selections are respected. Flags must be read from raw saved settings before merge (fixed). New mosques start with these specs automatically.
- Sunrise is not a prayer — it marks the end of Fajr (user-stated). Default sunrise iqamah delay 0 minutes; forced rule keeps it at 0 (same merge mechanism).
- Adhkar-image feature (shipped): text edit box hidden from settings; text preserved internally (merge, no data loss); images only (video rejected), 5 MB cap, local cached copy after upload for offline use, bundled default as permanent fallback, screen auto-updates after save.
- Settings merge mechanism gives existing mosques new defaults without losing saved settings.
- Next-prayer highlight rules (user-confirmed): sunrise always skipped; uses device time (offline-capable); window = iqamah time + configured prayer duration; no calculation → normal render, no error.
- Backend: Firebase Storage for uploads; Supabase available as alternative (unconfirmed migration). Mosque data in Firebase currently.
- Admin-only permissions enforced at database rule level; changing mosque login (email/password) requires a secure server-side step. Keep authentication requirements and references to secure storage.
- Deleting a mosque removes record, display settings, uploaded backgrounds, and revokes login access.
- Known background-caching bug: local copy saved only after successful online load; fails if internet drops first. Workaround (two default backgrounds) not fully implemented. Background identity keyed by filename only — stale local copies persist when image content changes.
- Tarawih times not computable automatically — would need per-mosque manual entry.
- Email-note rationale: mosque login email is the recovery channel; typos would lock the mosque out.

## Open questions & assumptions

- Verify the +1 minute margin against the reference site across seasons/dates (next check: user compares today's times; if any prayer differs, user sends both sides' numbers for adjustment).
- Keep Firebase or migrate to Supabase (storage and auth)?
- Which settings can admin edit: name/location only, or also login email, password, display settings?
- Deletion: remove immediately or archive for restoration?
- Display environment: fixed browser or installed app? Required offline duration?
- Do old background URLs still resolve, or deleted/expired? Are default backgrounds and adhkar images registered for PWA/offline precaching?
- Ramadan: which features matter most? Auto-activate by Hijri month or manual toggle? Fixed or varying tarawih time?
- Font scaling ×1.4–1.5 assumes content still fits on typical mosque screens; verify on short/small portrait displays.
- Amiri legibility at distance on mosque screens; verify readability in situ.
- Awaiting user confirmation whether portrait logo/menu left-right order is correct; assistant offered to swap if mirrored.