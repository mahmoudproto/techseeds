# Parents' challenge: connecting the two Google Sheets

The challenge page (`/challenge`, `/en/challenge`) keeps families and their daily marks in two Google Sheets in the academy's Drive:

- **Accounts:** "Tech Seeds – تحدي الشاشات – الحسابات". One row per child. Columns: family id, parent name, phone, login code, child id, child name (Arabic), child name (English), notes. Every row with the same phone and code is one family.
- **Records:** "Tech Seeds – تحدي الشاشات – السجلات". One row per child per day, written by the site. The three rule columns hold التزم or ما التزمش, and the last column adds up the day's points by itself.

Until the steps below are done, the page uses its built-in test accounts and keeps marks in the browser only.

## One-time setup (about 10 minutes)

1. Open the **accounts** sheet, then Extensions → Apps Script.
2. Delete what's in the editor and paste all of `docs/challenge-apps-script.gs`.
3. Check that `RECORDS_ID` at the top is the records sheet's id (the part of its link between `/d/` and `/edit`). It's already filled in for the sheet made on Dec 17.
4. Optional: put a long random word in `SECRET`.
5. Deploy → New deployment → type **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy, approve Google's permission screen, and copy the web app URL.
6. In Vercel (project techseeds) → Settings → Environment Variables, add `CHALLENGE_WEBHOOK_URL` with that URL, and `CHALLENGE_WEBHOOK_SECRET` if you set one. Pick the environments where the challenge should use the sheets (Preview first).
7. Redeploy the branch so the new variables are read.

"Anyone" only means the site can reach the script without a Google sign-in. The script answers only a correct phone and code, and only with that family's children.

## Adding a family

Add one row per child in the accounts sheet: same family id, phone and code on each row, a short child id (K1, K2…), and the child's name. Format the phone and code columns as plain text so leading zeros stay.

## After changing the script

Deploy → Manage deployments → edit → Version: New version. The URL stays the same.
