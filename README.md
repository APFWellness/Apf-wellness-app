# APF Wellness

Coaching and workout app for APF Wellness, a women's strength and wellness studio in Spokane Valley, WA.

## Local development

```bash
npm install
npm run dev
```

The app uses Postgres when `DATABASE_URL` is set. Locally it stores data in `.pglite/`. In production without Postgres it initializes PGlite in `/tmp/apf-wellness-pglite`. Schema and seed data apply automatically on first boot.

Sign in at `/login`. Trainer and client accounts start with no password.

Admin bootstrap requires the `OWNER_EMAIL` app secret to match the verified signed-in Grok Bot email. If `OWNER_EMAIL` is unset or empty, bootstrap fails closed and no one can claim the Admin account that way. When it matches, that owner opens `/login` and sets the Admin password for Amy Brantner (`fitbodybyamy@gmail.com`). After that, an Admin trainer uses **Team & Client Access** to create a one-time setup link or set a password for each trainer and client. Setup links open `/setup?token=...`, expire after 7 days, and work once.

Nutrition diaries use each client's Monday–Sunday calorie and macro targets. Food search reads the seeded studio library first, then Open Food Facts with no API key, and keeps the local results if that lookup is slow or offline.

The seeded master programs are APF's current Trainerize phases: BBB Gym Full Body, BBB Gym Program 5x plan, BBB Home 5x Plan, and BBB Home 4x Fullbody Program. Seeded clients are Amy Brantner, Katie Hornberger, Gregg Brantner, Leah Hofacker, and LaShara Davis.
