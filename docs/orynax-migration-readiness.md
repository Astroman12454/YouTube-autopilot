# ORYNAX — migration readiness (no production cutover)

## Existing system inspected (2026-11-21)
- The current Video Engine workflow installs Python 3.12, Node 22, npm packages, Remotion Chromium, FFmpeg, espeak-ng and fonts, then renders a storyboard.
- The Remotion project is in `video_engine/render3d`. Python requirements are in `video_engine/requirements.txt`.
- The publisher is a different workflow with owner/episode confirmation, editorial approvals and duplicate-publication claims. Do not bypass those controls.
- The `renders` branch and GitHub Issue #1 are used by the current pipeline. Changing the runner must not alter those contracts.

## Read-only host check
Run from the repository root on a candidate Linux server:

```bash
python3 scripts/orynax_host_preflight.py --strict
```

This outputs JSON with architecture, available disk, RAM, CPU count, and prerequisite versions. It does not install software, read secrets, render, or publish. A green result **does not certify** a production migration.

## Staged acceptance checklist
1. Provision an isolated runner on a dedicated server; no production credentials initially. Prefer x86_64 for the first benchmark, since the current workflow uses x86_64 `ubuntu-latest`; test ARM64 separately.
2. Install pinned Node 22, Python 3.12, FFmpeg, espeak-ng, fonts and the required npm/Python dependencies; install Remotion Chromium using the existing project commands.
3. Measure `npx tsc --noEmit`, the existing short pytest suite, and one isolated Remotion visual pilot without voice or publishing. Capture wall-clock time, memory peak and disk usage.
4. Perform one **approved, isolated** full resolution test render; inspect 1080x1920 frames, audio synchronization, captions, visual collisions, and manifest integrity.
5. Check exact compatibility with the `renders` branch, artifact retrieval and publication gates in dry-run. Never allow a candidate host to queue or post live videos.
6. Only after a successful benchmark, configure a dedicated self-hosted GitHub Actions runner with restrictive labels. Change `runs-on` for selected render/test jobs in a separate reviewed PR.
7. Keep one GitHub-hosted fallback, disable simultaneous production on both runners, rotate secrets if exposed, and verify rollback by rendering a known storyboard.

## Safety and cost
- Do not install the runner on a shared personal computer or use an untrusted public PR workflow with self-hosted runner credentials.
- Keep API tokens and publication credentials in a secret store; never commit them or place them in logs.
- A no-cost cloud free tier is not a guarantee of available capacity or adequate CPU for 4 videos/day.
- The budget estimate must include compute, storage, outbound transfers, retries, model/API charges and backups.
- No new publishing schedule or release permissions are enabled by this document.

## Decision gate
Accept a hosting provider only if a full scene-heavy render passes visual/audio QA at acceptable speed and the proposed monthly all-in cost is below the existing GitHub Actions overage. Preserve GitHub as the source of truth until production cutover is validated.
