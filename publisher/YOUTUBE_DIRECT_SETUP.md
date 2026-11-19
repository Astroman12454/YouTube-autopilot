# ORYNAX · YouTube direct uploads (no Buffer) · iPhone setup
Updated: 2026-11-19.

## Why
Buffer's Nov 2026 incident temporarily caps YouTube publications at 2/day on Free.
ORYNAX needs 4 different Shorts/day, each mirrored to TikTok/Instagram.
The YouTube Data API now has a dedicated upload quota bucket (official docs,
100 videos.insert calls/day default, subject to actual project permissions).
The direct uploader **does not consume Buffer's YouTube limit**.

## Current status
The GitHub workflow and SHA-pinned direct uploader are installed, but **no
live upload can run until the owner creates a Google Cloud project, authorizes
OAuth, and adds GitHub Actions secrets**. Never send the credentials in chat.
The routine is owner-confirmed manual for the first upload; unattended daily
execution requires a further, separately approved rollout.

## Step 1 — Google Cloud, on iPhone Safari
1. Open https://console.cloud.google.com/projectcreate
2. Sign into the Google account that administers the ORYNAX YouTube channel.
3. Project name: ORYNAX-YouTube-Direct. Create/select project.
4. Open https://console.cloud.google.com/apis/library/youtube.googleapis.com
   and **enable YouTube Data API v3** for that project.
5. Open https://console.cloud.google.com/auth/overview and configure Google
   Auth Platform. Audience: External (or Internal if supported by account).
   In Testing, add the email of your own Google account under Test users.
   Application name: ORYNAX Direct Uploader. Choose your support email.
   Add requested scopes:
   - https://www.googleapis.com/auth/youtube.upload
   - https://www.googleapis.com/auth/youtube.readonly
6. Open https://console.cloud.google.com/auth/clients and create an OAuth
   client of type **Web application**. Name it ORYNAX GitHub Uploader.
   Add this exact authorized redirect URI:
   https://developers.google.com/oauthplayground
   Record Client ID and Client secret **privately**.

## Step 2 — Authorize without sharing any secret in this chat
On iPhone Safari go to https://developers.google.com/oauthplayground
1. Open the gear icon (OAuth 2.0 configuration), enable 'Use your own OAuth
   credentials', fill in your own Client ID and Client secret.
2. Under Step 1 (Select & authorize APIs), enter the two scopes above
   separated by a space. Click 'Authorize APIs'.
3. Choose the Google identity/channel that owns ORYNAX, read requested
   permissions, and approve.
4. Back in OAuth Playground, press **Exchange authorization code for tokens**.
5. Copy the **refresh token**. Do not send it in chat.
6. If no refresh token appears, do not send other tokens: verify OAuth
   credentials, consent, and whether offline access was granted.
   IMPORTANT: refresh tokens for **External / Testing** applications can
   expire after 7 days; production/publishing setup may be needed for stable
   long-running unattended uploads.

## Step 3 — GitHub Actions secrets
Open https://github.com/Astroman12454/YouTube-autopilot/settings/secrets/actions
Create these three **repository secrets**:
- YT_OAUTH_CLIENT_ID  = your Google OAuth Client ID
- YT_OAUTH_CLIENT_SECRET  = your Google OAuth Client secret
- YT_OAUTH_REFRESH_TOKEN  = refresh token produced above
Never commit or post the values. Optional strongly recommended repository
**variable** YT_EXPECTED_CHANNEL_ID = the ORYNAX YouTube channel ID from
YouTube Studio > Settings > Channel > Advanced settings.

## Step 4 — First controlled Brink's retry only
Go to:
https://github.com/Astroman12454/YouTube-autopilot/actions/workflows/orynax-youtube-direct.yml

Run workflow > main:
- episode_id: 2026-11-19-brinks-robbery-1950-01-en
- confirm_episode_id: same exact identifier
- execute: true

Before any request, the script verifies that:
- original Brink's Buffer YouTube post ID 6afe428ba588bd6687aa118c
  still has status ERROR and NO public link;
- the ORYNAX Google account is authorized (channel title/handle checked);
- the final MP4 SHA matches signed review approval;
- a claim has not already been recorded.
It then uploads **only** to YouTube with the English source-referenced caption,
synthetic-media disclosure, and public privacy request. It records the ID and
verifies status. Never retry a failed/ambiguous upload until checking Studio;
the anti-duplicate claim intentionally blocks a second blind upload.

## Important limitations
- Scheduled GitHub automation for the next 4/day is NOT enabled yet.
- YouTube may require extra compliance checks, account features, verification,
  policy review, or account/project quotas. Confirm the resulting video's actual
  privacy status and Shorts eligibility in YouTube Studio.
- Buffer TikTok/Instagram scheduling continues unchanged.
- Source code exposes no OAuth secrets; GitHub only sends them as encrypted
  workflow secrets at runtime.
- Do not attempt to evade any platform rate limit or YouTube's own quotas.
