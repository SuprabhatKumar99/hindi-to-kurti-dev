# Release blockers
- Missing lockfile and unavailable dependencies; no successful production build, lint, full typecheck, Vitest or Playwright run.
- Legacy conversion package/API, independent mappings and font glyphs unverified; no DOCX generated or inspected.
- Workspace and document editor are separate; document-wide formatting only; recovery shared across tabs; backup restore non-atomic; settings backup incomplete.
- PWA generator tested only on synthetic assets; actual installation, update and offline operation unverified. Font imports session-only.
- E2E suite covers only a subset of 17 requested scenarios; no Edge, screen reader, contrast or mobile validation performed.
- No independent transliteration accuracy evaluation; fallback approximate. No complete dependency security or license audit.
- No before/after browser performance measurements. No public deployment. Do not classify as production-ready.
