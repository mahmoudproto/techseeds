# Parents' challenge: connecting the two Google Sheets

The challenge page (`/challenge`, `/en/challenge`) keeps families and their daily marks in two Google Sheets in the academy's Drive:

- **Accounts:** "Tech Seeds – تحدي الشاشات – الحسابات", with two tabs. Keep them in this order.
  - **First tab, الدخول (logins):** one row per login. A الدور (role) · B الاسم (name) · C الموبايل أو اسم الدخول (parent's phone, or a username like MoazGD) · D كود الدخول (code) · E رقم العائلة (family id) · F رقم الطفل (child id, students only) · G ملاحظات · H الفصول (teacher's classes, separated by commas, e.g. GD1, GD2; * for all).
    - **ولي أمر (parent):** one row, with the family id. Sees and ticks every child of that family. An empty role also means parent.
    - **طفل (child):** one row, with the family id and the child id. Sees only that child.
    - **مدرس (teacher):** one row, no family, with their classes in column H. Sees only the children in those classes.
    - Children and teachers are view only, and the script refuses their saves. Usernames and codes ignore spaces and capitals.
  - **Second tab, الأطفال (kids):** one row per child. A رقم العائلة · B رقم الطفل · C اسم الطفل · D اسم الطفل بالإنجليزي · E ملاحظات · F الفصل (class, e.g. GD1).
  Changing a code or a name is one cell.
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

1. On the kids tab, add one row per child with a new family id (F006…), a child id (K1, K2…) and the child's class.
2. On the logins tab, add one parent row with that family id, and one student row per child with the family id and child id.
3. Format the phone and code columns as plain text so leading zeros stay.

## After changing the script

Deploy → Manage deployments → pick the deployment → the pencil (edit) → Version: **New version** → Deploy. The web app URL stays the same, so Vercel needs no change. Don't use "New deployment" for an update: that makes a new URL.
