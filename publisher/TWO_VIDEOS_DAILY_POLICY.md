# ORYNAX · 2 different videos each day

**The daily creative target is TWO distinct videos total.** Each is mirrored to YouTube, TikTok and Instagram: the same two videos on each platform.

Timezone: Europe/Madrid. Campaign date starts with the first YouTube upload.

| Platform | First video | Second video |
|---|---|---|
| YouTube Shorts | 18:00 | 23:00 |
| TikTok | 19:00 | 00:00 on the following calendar day |
| Instagram Reels | 20:00 | 01:00 on the following calendar day |

This is the user's approved pilot hypothesis, **not a statistically proven optimal hour**.

Config: `publisher/ORYNAX_TWO_DAILY_SLOTS.json`.

**What is deployed:** persistent editorial scheduling policy; production target 2 videos/day; platform-specific time slots. **What is not deployed:** autonomous posting of new episodes or live Buffer posts for future days. Actual publication requires eligible MP4s and independent approval plus a SHA-pinned authorization, live Buffer queue check, and a verified post ID per platform. No invented future times or claims of publication.

On Buffer Free, observe the current two-post/day YouTube ceiling, and verify external posting status. An already failed YouTube post is NOT an excuse to blind-retry. The Nov 19 schedule was not altered by this file.

For daily monitoring, compare posts at 24h and 72h on each platform with country mix; do not use raw view count to assert the schedule is optimal, especially while the sample is tiny.
