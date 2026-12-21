# Free Liga v2 hosting and private Drive sync

## Current v3 publication

The dedicated `ligamahasiswa.pages.dev` project now serves v3 at root, including
the preserved `/` intro, `/utama/`, and legacy redirects/API aliases. Historical
v2-only instructions below are superseded for this production project.

The user approved moving the current v3 source into the existing private
`ligamahasiswamalaysia/liga-v2` repository's production `main` branch. The updated
hourly workflow syncs bilingual sheet copy, public-safe private-Drive snapshots
and Instagram before testing/building/publishing. It retains existing secrets
and fails closed on invalid Sheets/Drive content. Public Instagram fetching can
be blocked; see `INSTAGRAM.md` for the free authorised API connection.

The public committee refresh endpoint serves only optimised public portraits,
names and roles. Open committee galleries and Media Liga check published updates
every minute. Google Drive originals/credentials and member records remain
private. This is scheduled publication, not instantaneous Drive push delivery.

## Architecture

- Cloudflare Pages **Free**, with a free `<project>.pages.dev` hostname and HTTPS.
- A **private** GitHub repository and standard Ubuntu GitHub Actions runners.
- Hourly scheduled Drive sync at minute 17, plus manual runs and pushes to `main`.
- A dedicated Google service account, with Viewer access to the supplied Drive root only.
- Static, optimized image copies and a last-successful snapshot committed to the private repository. No runtime database, paid storage, always-on server, or external scheduler.
- The built site lives at **`/v2/`**, including intro, chapters, design system, QR destinations, fonts, media and scripts. Open `/v2/utama/` to skip the intro. The source intro files remain unchanged.

Do not add a payment method or enable paid plans, Workers Paid, R2, or paid Google services. Free allowances are finite: quota exhaustion may stop sync/deployment or affect availability, but this setup must not be upgraded automatically. GitHub Free private repositories currently include 2,000 standard-runner minutes/month, shared with your other workflows. Each short job is rounded up; an hourly job can still exceed the allowance if it takes several minutes. Review usage after launch. Schedules are best-effort, not precise or instantaneous.

The steps below document account setup and deployment maintenance. Current provisioning status follows.

**Provisioning complete:** Production is **https://ligamahasiswa.pages.dev**, forwarding to `/v2/`. `CLOUDFLARE_PAGES_PROJECT` is **`ligamahasiswa`**. The earlier `liga-mahasiswa-v2` project remains preserved, but is not the selected target. Source is uploaded to the private `ligamahasiswamalaysia/liga-v2` repository, workflow-upload permission is approved, and hourly Actions are enabled. The [first automated end-to-end run](https://github.com/ligamahasiswamalaysia/liga-v2/actions/runs/42446362002) passed: it synced a real Drive update, ran all tests/build checks, committed the snapshot and deployed to Pages in a 33-second job.

## 1. Google setup, without billing

1. Create a Google Cloud project. **Do not attach a billing account.**
2. Enable the **Google Drive API** only. The Drive API itself does not require paid billing.
3. Create a service account dedicated to the website. Do not grant project Owner/Editor roles or domain-wide delegation.
4. Create a JSON key for that service account. Keep it outside this repository; never paste it into a chat, frontend code or a `VITE_` environment variable.
5. In Google Drive, share the existing `ligamahasiswa.my` folder with the service account's `client_email`, as **Viewer**. Keep general access **Restricted**. Confirm nested folders inherit that access.
6. Save the JSON key as the GitHub Actions secret `GOOGLE_SERVICE_ACCOUNT_JSON`.

Set the repository variable `DRIVE_ROOT_FOLDER_ID` to your shared Google Drive root folder ID.

## 2. Drive folder contract

```text
ligamahasiswa.my/
  Cawangan/
    1. Liga Mahasiswa Malaysia/
      Jawatankuasa/
        3. Setiausaha - Nama Penuh.png
      Logo Black - Liga Mahasiswa Malaysia.png
      Logo White - Liga Mahasiswa Malaysia.png
    2. Liga Mahasiswa UM/
      Jawatankuasa/
        1. Presiden - Nama Penuh.png
        2. Timbalan Presiden - Nama Lain
      Logo - Liga Mahasiswa UM.png
    10. Nama Cawangan Baharu/
      Jawatankuasa/
        1. Jawatan - Nama Penuh
```

- An optional positive `N.` prefix controls chapter and position order numerically (2 before 10), but is never displayed in names, roles or URLs. Unnumbered entries follow numbered entries alphabetically. People sharing a numbered position are alphabetical by name. `Liga Mahasiswa Malaysia` is always the first committee section, regardless of its prefix, never an active chapter tile.
- Portraits are read **only from the direct `Jawatankuasa` subfolder** of each chapter/national folder. An optional number prefix on `Cawangan` or `Jawatankuasa` is also supported. Duplicate clean chapter names or multiple Jawatankuasa folders abort the sync safely.
- Portrait filenames split at the first literal ` - ` after removing the ordering prefix. Hyphens and further separators in a full name are preserved. An extension is **not required**; Google Drive MIME metadata identifies images and the content must decode successfully.
- Chapter-level `Logo - name`, `Logo Black - name` and `Logo White - name` images are separate brand assets, never committee members. Only one image per variant is allowed. Non-logo images at chapter level, non-image files, deeper portrait subfolders and shortcuts are ignored.
- The generic `Logo - name` supplies chapter tiles/hero logos, replacing the old static metadata logo. Black/white variants are retained separately in the snapshot (`nationalLogos` or chapter `logos`), without replacing the existing typographic LIGA wordmark. Logo conversion preserves colours, transparency and proportions. Deleting the generic Drive logo shows the existing placeholder rather than restoring an obsolete static logo.
- Every committee portrait and recognized logo must have a valid name. One malformed/unsupported/oversized image or failed nested-folder read aborts the entire sync rather than partially removing people. Logos misplaced inside Jawatankuasa also abort the sync.
- A missing or empty Jawatankuasa folder does not create an active chapter, **even when chapter logos exist**. Deleting/moving a portrait, emptying Jawatankuasa, or removing a chapter folder removes it from the next successfully published snapshot.
- Sync requires complete, paginated listings twice. API errors, partial searches, missing root/Cawangan access, failed downloads and changes during the run block publication. The last deployed site remains online.
- Successful publication updates subsequent page loads. Already-open tabs need a reload to receive the new directory; this is scheduled publishing, not a live push into open pages.
- A complete listing is authoritative for which files belong to the directory. Drive cannot distinguish every access-revocation scenario from removal in a listing: manage permissions at the shared root and preserve inheritance. Revoking individual child access can make that child disappear from the directory.
- The input limit is 20 MB / 40 megapixels per image. Portraits become WebP at most 1600 × 2000; logos become lossless WebP at most 800 × 800. Neither is enlarged, and EXIF/GPS is stripped. Directory limits are 500 portraits, 300 logo metadata entries and 75 MB of published optimized assets. Limit failures preserve the old site.

`data/chapter-details.json` maps the five existing chapter names to their distinct layouts and supplied contacts. Keys match the clean name **without** its number prefix. Legacy static logo entries remain as reference only; Drive is now the logo authority. The file does not activate chapters or supply committee identities. New names get a basic page with the existing design-system components, without invented campus details or contacts. Unknown routes use a clean slug plus a short stable hash; private `data/drive-state.json` keeps URLs stable on folder rename or renumbering.

All displayed portraits and names become public, although the Drive originals remain private. Obtain the subjects' permission before publishing. Removing a portrait from the current site cannot revoke downloads, browser caches or historical deployment copies. Snapshot/history copies also remain in the private Git repository; access to that repository must be limited to trusted maintainers.

## 3. GitHub setup

1. Create a **private** repository. This working folder is not yet a Git repository. Initialise and push it only after reviewing the files you intend to include; do not upload `.env`, JSON keys, backups, or unrelated reference images.
2. Use `main` as the default branch. Enable Actions and allow this repository's workflow to write repository contents. If branch protection blocks the sync bot, arrange a permitted bot/pull-request process; do not remove protections blindly.
3. Add the Google secret above under **Settings → Secrets and variables → Actions**.
4. Do not add a payment method. Keep paid usage disabled and monitor Actions minutes. Avoid larger runners and paid Marketplace actions. The workflow uses Ubuntu standard runners only.

## 4. Cloudflare Pages setup

1. Create a Cloudflare account on the free plan, without adding a card.
2. Create a **Pages** project using **Direct Upload**, not a Workers application. Pick a project name, such as `liga-mahasiswa` if available. Do **not** enable Git-based automatic deployments: this workflow deploys explicitly only after a successful sync/build.
3. If the dashboard asks for an initial upload, upload the contents of a locally built `dist` directory, not its parent. Before Drive is connected, the directory will honestly show "awaiting first sync".
4. Create a scoped API token with **Account → Cloudflare Pages → Edit**, limited to the intended account. Do not use the global API key.
5. Add GitHub Actions secrets:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
6. Add the repository variable `CLOUDFLARE_PAGES_PROJECT`, exactly matching the Pages project name.
7. Run **Actions → Sync Drive and publish Liga v2 → Run workflow**. A failed sync must remain failed; do not bypass it to deploy partial data.
8. Visit `https://<project>.pages.dev/v2/utama/`, `/v2/jawatankuasa/`, and `/v2/cawangan/`.

The workflow commits only generated directory data and images, without credential material. It does not deploy when an hourly check finds no public content changes. Failed builds or pushes do not deploy. If deployment fails after the snapshot commit, rerun manually: manual/push runs deploy even when Drive content is unchanged.

Cloudflare production deployment history offers rollback. A rollback also restores the older committee directory. Re-run the sync manually when ready to publish the current directory again.

**Direct deploy without Actions.** When authenticated locally with Wrangler (`npx wrangler login`), a build can be published straight from your machine with `npm run build` then `npx wrangler pages deploy dist --project-name ligamahasiswa --branch main`. Set `CLOUDFLARE_ACCOUNT_ID` and `VITE_SHEETS_WEBAPP_URL` in `.env` (a build without `VITE_SHEETS_WEBAPP_URL` produces the "Penghantaran belum disambungkan" fallback form).

## 5. Custom subdomain later

The free `pages.dev` address requires no domain purchase. Later, obtain permission to use someone else's domain or buy your own, then add a custom hostname in **Pages → Custom domains** and follow its DNS instructions. HTTPS is included. Never assume a domain is owned because its name is used for the Drive folder.

Use a dedicated hostname, for example `liga.example.org`, with the site at `https://liga.example.org/v2/utama/`. This package deliberately contains no live website outside `/v2/` (apart from hosting headers, a root 404 and an entry redirect from `/` to `/v2/`). Do not upload this package over an existing Pages project serving the old site: Pages deployments replace a project's output. Serving v1 at `/` and v2 at `/v2/` on the **same hostname** requires a combined deployment or separately configured routing first, including removing that entry redirect.

## Local work

```powershell
npm install
npm run dev -- --port 5174 --strictPort
# Open http://localhost:5174/v2/utama/
npm test
npm run build
npm run preview -- --port 4174 --strictPort
# Open http://localhost:4174/v2/utama/
```

For a local authorised sync, put `GOOGLE_SERVICE_ACCOUNT_JSON` in the ignored `.env` file (single-line JSON wrapped in single quotes), then run `npm run sync:drive`. Restart Vite after changing the snapshot. Review the generated data before deploying.

Cloudflare Pages serves the static site, not `server/index.js`. Instagram retains its archive fallback unless a separate server-side adapter is supplied. Registration and member lookup remain client-side; this change does not invent a submission backend.
