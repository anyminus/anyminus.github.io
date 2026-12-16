# Deployment / обслуживание

Source: anyminus/app@a81b1f760350c5a4d2fb9d21709adc1e74e31f62, successful app CI 599. Root Pages is an independent static promotional site, not a second karaoke player. The app remains at /app/ and in Telegram.

1. Owner policy (2026-12-04): all current and future public AnyMinus repositories use only free standard GitHub-hosted runners (`ubuntu-24.04`). Never attach the private VPS runner to public repositories. Paid/larger runners are prohibited; technical and storage limits still apply. Private repositories use separately authorized self-hosted runners.
2. In Settings → Pages select GitHub Actions as Source. Use the custom workflow, not branch-based Jekyll builds. Only the custom Promo Pages workflow is authorized.
3. A main push builds, verifies and publishes the static site. To retry manually, run Promo Pages on main with publish=true. It verifies the complete dist package before deploying. It uses public static artifacts only; no secrets or user media are embedded. 
4. Check https://anyminus.github.io/, https://anyminus.github.io/banner-v1.jpg, and existing /app/, /app/panel/, /app/architecture/ after deployment. Verify Telegram CTA, social preview, inline videos, mobile Safari, Android, desktop and keyboard access. Do not infer successful publication from CI alone.

The existing source build generates the exact approved logo master and candidate JPG previews (1200×628, 1080×1920); campaign use still requires approval. The telemetry API is separately gated in core; this repo never enables it. The site does not auto-upload personal recordings. No paid services, no paid runners, no app release tags. Dependencies: sharp exact version as in app; the source app does not have a package-lock at the imported revision, so the first build resolves transitive npm dependencies. Retain the generated lockfile after successful build before subsequent dependency changes. Future root site changes belong here; synchronize app promo preview deliberately, not by overwriting unrelated app code. 

The hosted workflow uses a separate concurrency group (`promo-pages-hosted`) so an obsolete queued self-hosted run cannot block publication. Cancel obsolete queued VPS jobs in the Actions UI. After deployment, the workflow checks the public landing and social preview JPG over HTTPS. A successful build without a deployment receipt is not a successful publication.

## Telegram previews
The canonical page serves a complete Open Graph image contract and a new preview URL social-preview-v2.jpg, byte-identical to the existing public banner. The deployment smoke checks HTML and JPEG MIME/magic bytes using a TelegramBot user agent; this is not a real Telegram crawler or proof of cache refresh. Existing messages can retain their old previews. If a freshly shared URL still shows stale text-only data, use Telegram @WebpageBot for the canonical root URL. Campaign photo/Story approval remains separate; no new logo or artwork was created.

## Dedicated Cloudflare Pages promo for anyminus.ru

Build the independent promo repository only. Do not reuse the Telegram Mini App project, change its domain, or change any Workers or API addresses.

- GitHub Pages retains its current default canonical URL when `ANYMINUS_PROMO_TARGET` is unset or set to `github-pages`.
- For the separate Cloudflare Pages promo production build, set `ANYMINUS_PROMO_TARGET=cloudflare-pages`, use Node 22, run `npm run build && npm test`, and publish `dist`. The build environment is not shipped to the browser. Other target values fail the build.
- First verify the Pages preview serves the landing, social JPEG, and CSS/JS, and the CTA opens the same Telegram Mini App. After separately connecting the apex, verify HTTPS, canonical and social card URLs on `anyminus.ru`, and the www redirect. Do not redirect the Mini App or API.
- The only promo route on each host is /. Retired /sing/ returns HTTP 404. Copy the four verified demo videos and logo into /assets/media/. Full lesson catalogues stay on GitHub Pages.
- /terms/ and /terms/en/ contain bilingual drafts, including rights, privacy, cookies and consent sections. Both are static, with no tracking, acceptance logging or form collection. Keep the cookie inventory in sync with the deployed scripts. Check the support mailbox separately. Do not mark the drafts effective before confirming the operator, processing details, secure submission process and the acceptance flow.
- All Mini App launch buttons on the landing and both video catalogues use https://t.me/anyminusbot?startapp=website. Preserve the separate support link.

## Video lessons on GitHub Pages

The GitHub target publishes /lessons/ and links to it from the promo navigation. Add or edit entries in lessons/lessons.json; keep the two-digit IDs, corresponding MP4 and poster stable for share links. Videos are public teaching examples only; do not commit source stems, customer recordings or credentials. The Cloudflare target keeps its existing landing-only output.

Lesson catalogue v2 starts with the topic list and search. Only an explicit lesson selection starts playing; a direct lesson URL opens the player paused. Closing returns to the list. Keep the two-digit IDs and increment asset cache keys when replacing media. Each lesson needs real, approved catalogue song assets and an audible audio track; preserve the demonstration sound above its quiet backing. The offline media gate decodes each MP4 and measures the minimum one-second level, and the static build tests pin all 12 published MP4 hashes to lessons/quality.json. Never substitute demo songs or invented lyrics for missing catalogue content.

In camera lessons 07–10, the camera feed shows a fictional, generated performer. Capture the interface itself from the working app; preserve the exact karaoke audio packets, controls and captions. Do not edit out attribution embedded in the generator's footage.

## Independent narrated tutorial series

Owner approved noncommercial publication and confirmed rights on 2026-12-14. Publish /tutorials/ on GitHub Pages alongside the unchanged /lessons/ collection. Source: anyminus/app@3c1a71840bad1b4d156a02445e5b9309de6cea86 (tutorials-public-v3, run 49198769025, approved 16/16 tutorial videos from run 49192389304). The pinned source branch contains only final MP4s, posters and minimal metadata, not narration WAVs, credentials or account data. Episode 10 is a demonstration using prerecorded animated footage within the real application interface, not physical dual-camera device acceptance. At the owner's direction there is no special footage label in the video. Physical device verification remains outstanding; technical provenance is retained in the catalogue. Episode 02 shows the authentication prerequisite without submitting a generation request; episode 12 verifies browser video download, not separate stem export. All 15 previously published MP4 and poster SHA-256 hashes are unchanged. No commercial license is claimed; visible elevenlabs.io attribution is mandatory. The ordinary Promo Pages workflow checks out the pinned assets without cross-repo write credentials, verifies SHA-256 per file, builds /tutorials/ and live-checks all 32 assets plus existing /lessons/. Local GitHub-target builds may use TUTORIALS_SOURCE_DIR or fetch immutable public raw assets. Cloudflare landing-only output is unchanged. Future batches require new exact source revision and receipt; never overwrite existing lessons or app deployment.

## Live product screens — 16 December 2026

The main product phone and recording gallery use authentic captured app playback. Muted loops run only while the selected screen is visible. The song is audible after the visitor presses the sound button. Background tabs, offscreen sections and modal lessons pause the loops. Respect reduced motion, with manual playback available. Capture source and camera provenance are stored next to each clip. Scripts/media-check.mjs verifies audible AAC, duration and moving frames. Browser checks cover both desktop and mobile layouts.

Owner correction (2026-12-16): the Russian homepage recording phone and gallery both reuse the existing approved lesson 07 footage and poster (the earlier photorealistic fictional performer), cropped to the original phone frame. Do not select the illustrated camera recording on the homepage. The original lesson audio and media hashes are unchanged; this is prerecorded demo footage, not a verified recording of a physical person or a live camera. The earlier animated camera asset remains historical and unused by the Russian homepage.

Owner correction (2026-12-16): the first screen has only the primary Telegram launch action in its action row; remove the synthetic ambience toggle on all viewport sizes. Keep the mixer demo and product-video sound controls independent of the hero.

The English homepage at /en/ uses Jingle Bell Rock — Bobby Helms as selected by the owner. Publish only after exact ready-track lookup, capture of the chorus in the English player and camera, finished-clip capture, decoded AAC/H.264 verification and source-receipt hash checks. Never reuse Russian song media on the English route or substitute a title over an unrelated recording. The photorealistic demo camera is prerecorded and cropped from the earlier approved example; physical device and lip-sync are not verified. Both language routes omit the hero sound toggle.
