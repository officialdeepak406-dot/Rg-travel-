# RG Admin Studio — deployment setup

The admin portal is served from `/admin.html`. It uses a Vercel serverless endpoint at `/api/admin` and writes approved image replacements to the existing GitHub repository.

## Required Vercel environment variables

Add these in the Vercel project connected to `rgtravels-mu.vercel.app` under **Settings → Environment Variables**. Apply them to Production and Preview, then redeploy.

| Variable | Purpose |
|---|---|
| `ADMIN_USERNAME` | The administrator username you choose |
| `ADMIN_PASSWORD` | A long, unique admin password (at least 16 characters) |
| `ADMIN_SESSION_SECRET` | A random secret used to sign secure admin sessions |
| `GITHUB_TOKEN` | Fine-grained GitHub token with Contents: Read and write access to this repository |
| `GITHUB_REPOSITORY` | `officialdeepak406-dot/Rg-travel-` |
| `GITHUB_BRANCH` | `main` |

Generate a session secret locally with:

```bash
openssl rand -hex 32
```

Do not put any of these values in HTML, JavaScript, or GitHub source files. The GitHub token is used only by the server-side API.

## GitHub token permissions

Create a fine-grained personal access token limited to this repository. Grant **Contents: Read and write**. Do not grant organization or unrelated repository access. Store the token only as the Vercel `GITHUB_TOKEN` environment variable.

## Current implementation scope

- Admin login UI with username/password fields.
- Signed, HTTP-only, Secure, SameSite=Strict session cookie.
- Server-side login verification using Vercel environment variables.
- Server-side GitHub image replacement endpoint with an explicit allowlist.
- Vehicle image manager for 8 vehicle pages.
- Homepage Tempo Gallery manager for all 8 existing image slots.
- Signature Trips manager for all 14 destination pages, including homepage card, main page image and 4 gallery images.
- Homepage hero image manager for 4 slides.
- Footer entry point to `admin.html`.

## Not yet enabled

- Vehicle fare publishing. The existing pages use different tariff markup; those fields must be mapped and verified before fare updates are enabled.
- Exact uploaded logo file replacement. The portal currently uses the TEAM RG logo asset already present in the repository (`assets/images/team-rg-logo.svg`).
- Production authentication and publishing are not active until the Vercel environment variables above are configured and the branch is deployed.

## Publishing behavior

After a successful image replacement, the API updates the existing file path on the configured GitHub branch. The Vercel Git integration should deploy the new commit. The admin interface never accepts arbitrary repository paths; it only accepts image paths listed in `admin/manifest.json`.
