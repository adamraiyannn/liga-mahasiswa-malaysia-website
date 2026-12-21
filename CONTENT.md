# Bilingual website copy

## Editing

All editorial copy now lives in **Elemen only**:

`SEKSYEN | KATEGORI | CATEGORY | ELEMEN | ELEMENT | PENERANGAN | DESCRIPTION`

| SEKSYEN | Row purpose |
| --- | --- |
| `/utama` | Homepage component. KATEGORI selects Pengenalan, Slogan, Teras, Aksi, Ahli, Jawatankuasa, Kampus, Media or Daftar; CATEGORY is its English label. |
| `/sejarah` | History narrative. KATEGORI/CATEGORY are optional organisational labels, not visible headings or routing identifiers. |
| `/jawatankuasa`, `/kampus`, `/daftar`, `/ahli` | One page introduction each; categories can be blank. |
| `Teras` | One principle per row; the current rotator requires three principles. |
| `Aksi` | One activity per row; both category columns are required. |

ELEMEN/ELEMENT supply Malay/English titles; PENERANGAN/DESCRIPTION supply
Malay/English descriptions. Within a SEKSYEN group, row order determines display
order, except that Aksi is intentionally shuffled per visit. Blank history
opening/closing titles remain allowed with accessible labels. Paragraphs can be
separated by blank lines.

Column order can change because lookup uses header names. No extra IDs, ordering
columns or legacy `/utama` or `/sejarah` sheet tabs are needed. The importer never
modifies sheet cells. Only these editorial columns are exported; Ahli and arbitrary
ranges remain private. Wording is preserved exactly, including deliberate edits.

## Translation

Automatic translation is disabled. MY reads the Malay columns and EN reads the
English columns in Elemen. Missing required English blocks publication
instead of generating machine translation. A blank Malay title/description may
have a blank English equivalent.

The initial English columns in the former three-tab structure were populated with reviewed text, reusing original
translations where they matched. Only 126 blank English cells were filled;
Malay and any existing English were preserved. `data/english-seed.json` records
the reviewed migration, bound to the exact Malay source at that time.

Original source arrays remain, and `data/english-original.json` archives 305
original translations. `?b=EN` selects normal sheet English. Explicit
`?b=EN&english=original` remains an archive comparison, not the normal language
mode. Session preferences from the discontinued automatic trial are ignored.

## Publishing

The recommended publisher is now the existing private repository's
`Sync and publish Liga` GitHub workflow. It runs hourly, on production-source
pushes, or manually with
`gh workflow run publish.yml --repo ligamahasiswamalaysia/liga-v2`.
Publish reviewed source changes to production main before requesting a release.
The preserved local v1/v2 worktrees must not be merged or overwritten.

`npm run sync:content` updates the local bilingual snapshot only.
`npm run publish` remains the direct-upload fallback: it validates/tests/builds
but does not refresh private Drive without its credentials. Do not use that
fallback with an older local image snapshot after the automatic publisher has
synced newer production assets. A failed sync must not be bypassed.

Sheet edits appear after the next successful content sync/build/deployment,
not immediately. The user has approved publishing current v3 to the existing
private production repository and updating the hourly workflow. It syncs bilingual
content, Instagram (authorised API when connected, otherwise best-effort public
fetching), and private Drive, then tests/builds and deploys changed content.
Existing GitHub secrets, production hostname and free services are preserved.

Drive updates are complete validated snapshots, not direct public Drive links.
Open homepage/committee galleries check the published snapshot every minute;
new portraits/roles become visible after a successful sync and publication.
No member records or private Drive state are exposed by that refresh endpoint.

The existing Apps Script URL is preserved. Version 35 serves a read-only
`?action=site-content` handler and separate Content file without LanguageApp.
The schema-v2 export reads Elemen only and preserves its row order. Registration
code and OAuth scopes are unchanged. The temporary authenticated
English-only migration route/file was removed immediately after filling the
cells. The normal exporter has no write path and never
acquires the registration lock. No registration, verification email or
member-sheet writes were used to test this.
