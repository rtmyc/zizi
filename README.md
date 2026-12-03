# ZIZI

When the zizi calls, you're ready.

Work in progress for Kiroween 2026.

## Environment variables

Copy web/.env.example to web/.env and fill in the values. Only these two reach the browser.

- VITE_API_BASE_URL: the base URL of the confirm API. Leave it empty to run without Confirm with AWS.
- VITE_VAPID_PUBLIC_KEY: the public Web Push key. Leave it empty to run without push.


## Privacy

No video leaves the device. When Confirm with AWS is on, single snapshots are sent to Amazon Rekognition for confirmation. AWS documents that its AI services may use and store customer content for service improvement unless the account opts out through an AWS Organizations AI services opt-out policy, and Amazon Rekognition is on the supported list. Turn Confirm with AWS off to keep everything local.