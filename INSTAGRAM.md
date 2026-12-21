# Instagram feed

Media Liga polls `/api/instagram` when opened, when returning to the tab, and
every 60 seconds while visible. The Pages endpoint serves the most recently
published snapshot. New snapshots are fetched automatically by the publisher;
there is no manually maintained list of posts.

## Dependable refresh: authorised API

Meta's Instagram API does not require a paid subscription or a payment method.
Use an eligible Business or Creator account and a Meta developer app with
Instagram API with Instagram Login. The account owner must authorise access.

Store these in the existing private repository's Actions secrets:

- `INSTAGRAM_ACCESS_TOKEN`: the authorised account token, with the applicable
  media-read permission (currently `instagram_business_basic`).
- `INSTAGRAM_USER_ID`: the connected numeric Instagram account ID.

Never send a token in chat, place it in a sheet, commit it, or expose it through
`VITE_*`. `gh secret set INSTAGRAM_ACCESS_TOKEN --repo ligamahasiswamalaysia/liga-v2`
accepts the secret privately through its prompt.

The hourly publisher uses the official adapter when credentials exist, selects
the latest ten available media items, downloads optimised WebP thumbnails and
publishes them to the existing Pages project. Only `ligamahasiswa.my` is accepted.
The token must be renewed before expiry; OAuth connection/token management still
requires the account owner and is not silently configured by this project.

## Without an authorised connection

The publisher attempts the public profile without a login. Instagram may hide
posts or block this access. A blocked refresh emits an Actions warning and
retains the last successful feed; it does not invent newer posts. Public
fetching is best-effort, not a dependable live integration.

GitHub scheduling and Pages publishing are not instantaneous. After a successful
refresh/deployment, an already-open carousel picks up the published feed on its
next visible one-minute check, unless focus or dragging would be interrupted.
No paid feed widget or billing-enabled service is used.

Official reference:
https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started/
