# Parents' challenge: connecting the two Google Sheets

The challenge page (`/challenge`, `/en/challenge`) keeps families and their daily marks in two Google Sheets in the academy's Drive:

- **Accounts:** "Tech Seeds – تحدي الشاشات – الحسابات". One row per login, with these columns:
  A رقم العائلة (family id) · B الاسم (whose login) · C الموبايل أو اسم الدخول (parent's phone, or a username like MoazGD) · D كود الدخول (code) · E رقم الطفل (child id) · F اسم الطفل · G اسم الطفل بالإنجليزي · H ملاحظات · I الدور (role).
  - **ولي أمر (parent):** one row per child, same family id, phone and code on each. Can tick and change. An empty role also means parent.
  - **طفل (child):** one row: family id and child id the same as on the parent's row, username in C, code in D. Sees only their own points.
  - **مدرس (teacher):** one row: name, username, code, role. Leave family and child empty. Sees every child, view only.
  The script refuses saves from child and teacher logins. Usernames and codes ignore spaces and capitals, so moazgd matches MoazGD.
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

Add one parent row per child, then one child row per child (role طفل), and one teacher row (role مدرس). Format columns C and D as plain text so leading zeros stay.

Note: the page's login box still takes a phone number and digits only. Child and teacher logins, and codes with letters, work once the page is updated to match.

## After changing the script

Deploy → Manage deployments → edit → Version: New version. The URL stays the same.
