# ORYNAX: connect Cloudinary (credentials in GitHub Actions secrets only)

Cloudinary account was created by the user on 2026-11-18. **No access is authorized until credentials are supplied through GitHub repository secrets.**

1. Open https://console.cloudinary.com/ → Settings → API Keys.
2. Locate **Cloud Name**, **API Key** and **API Secret**. Do not send any value in ChatGPT, Claude, email, screenshots or GitHub issues.
3. In https://github.com/Astroman12454/YouTube-autopilot/settings/secrets/actions add these **Repository secrets**, matching exact names:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
4. The workflow `ORYNAX - Cloudinary Connection Check` performs only GET `/v1_1/<cloud_name>/ping` with Basic Auth. It **never uploads**, modifies, deletes, or lists media.
5. Once the three secrets are saved, re-run the failed job or dispatch the workflow. It reports success without revealing credentials.

## Next phase (not enabled yet)
- Validate final render and editorial approval separately.
- Upload MP4 into a dedicated `orynax/` folder using Cloudinary signed `video/upload` API, with `overwrite=false`, versioned immutable IDs, file hash/idempotency and public HTTPS `secure_url` validation.
- Send the public MP4 URL to the Buffer publishing layer only when explicitly approved, and confirm per-channel completion.
- **No production upload or publishing is enabled by the current PR.**

Docs: https://cloudinary.com/documentation/developer_onboarding_faq_find_credentials and https://cloudinary.com/documentation/admin_api .
