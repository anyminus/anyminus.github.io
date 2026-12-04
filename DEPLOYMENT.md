# Deployment / обслуживание

Source: anyminus/app@a81b1f760350c5a4d2fb9d21709adc1e74e31f62, successful app CI 599. Root Pages is an independent static promotional site, not a second karaoke player. The app remains at /app/ and in Telegram.

1. Owner policy (2026-12-04): all current and future public AnyMinus repositories use only free standard GitHub-hosted runners (`ubuntu-24.04`). Never attach the private VPS runner to public repositories. Paid/larger runners are prohibited; technical and storage limits still apply. Private repositories use separately authorized self-hosted runners.
2. In Settings → Pages select GitHub Actions as Source. Use the custom workflow, not branch-based Jekyll builds. Only the custom Promo Pages workflow is authorized.
3. A main push builds, verifies and publishes the static site. To retry manually, run Promo Pages on main with publish=true. It verifies the complete dist package before deploying. It uses public static artifacts only; no secrets or user media are embedded. 
4. Check https://anyminus.github.io/, https://anyminus.github.io/banner-v1.jpg, and existing /app/, /app/panel/, /app/architecture/ after deployment. Verify Telegram CTA and social sharing, mobile Safari, Android, desktop, keyboard access and consent off/on. Do not infer successful publication from CI alone.

The existing source build generates the exact approved logo master and candidate JPG previews (1200×628, 1080×1920); campaign use still requires approval. The telemetry API is separately gated in core; this repo never enables it. The site does not auto-upload personal recordings. No paid services, no paid runners, no app release tags. Dependencies: sharp exact version as in app; the source app does not have a package-lock at the imported revision, so the first build resolves transitive npm dependencies. Retain the generated lockfile after successful build before subsequent dependency changes. Future root site changes belong here; synchronize app promo preview deliberately, not by overwriting unrelated app code. 

The hosted workflow uses a separate concurrency group (`promo-pages-hosted`) so an obsolete queued self-hosted run cannot block publication. Cancel obsolete queued VPS jobs in the Actions UI. After deployment, the workflow checks the public landing and social preview JPG over HTTPS. A successful build without a deployment receipt is not a successful publication.

## Telegram previews
The canonical page serves a complete Open Graph image contract and a new preview URL social-preview-v2.jpg, byte-identical to the existing public banner. The deployment smoke checks HTML and JPEG MIME/magic bytes using a TelegramBot user agent; this is not a real Telegram crawler or proof of cache refresh. Existing messages can retain their old previews. If a freshly shared URL still shows stale text-only data, use Telegram @WebpageBot for the canonical root URL. Campaign photo/Story approval remains separate; no new logo or artwork was created.
