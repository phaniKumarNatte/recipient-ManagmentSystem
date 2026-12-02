# Recipient Management System: Getting Started

This guide covers running the finished application, testing it, and studying how it was built,
step by step, through the git history.

- `readme.md` is the original project brief.
- `docs/` holds the handbook. Start with `docs/DEVELOPMENT_ROADMAP.md`.
- `backend/` is the Node.js + Express + TypeScript + MongoDB API.
- `frontend/` is the React + Vite + TypeScript + Tailwind web app.
- `postman/` holds the Postman collection and environment.

---

## 1. What you need

- **Node.js 20 or newer.** Check with `node -v`.
- **MongoDB** running at `mongodb://127.0.0.1:27017`. A local MongoDB Server works; on Windows
  it runs as the "MongoDB" service. MongoDB Compass is only a viewer: connect it to the same
  address to look at the data.
- **Optional:** Postman, for testing the API by hand.

## 2. First-time setup

Open two terminals, one for the backend and one for the frontend.

**Backend**

```bash
cd backend
npm install
cp .env.example .env        # then set JWT_SECRET to a long random string (see the comment in the file)
npm run seed                # creates the demo users and 50 sample recipients
npm run dev                 # API on http://localhost:5000/api
```

**Frontend**

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # app on http://localhost:5173
```

Open http://localhost:5173 and sign in with one of the demo accounts:

- **Administrator:** `admin@example.com` / `Admin@12345` (can do everything)
- **Viewer:** `viewer@example.com` / `Viewer@12345` (read-only)

To start over with fresh sample data, run `npm run seed -- --reset` in `backend/`.

## 3. Useful commands

**Backend (`backend/`)**

- `npm run dev`: start the API with auto-reload
- `npm test`: all tests (unit and integration; MongoDB is in memory, so your data is never touched)
- `npm run test:unit` and `npm run test:integration`: run one kind of test
- `npm run test:coverage`: tests plus a coverage report in `coverage/index.html`
- `npm run typecheck`, `npm run lint`, `npm run format`: code quality
- `npm run build` then `npm start`: the production build (`dist/`)
- `npm run seed` or `npm run seed -- --reset`: demo data

**Frontend (`frontend/`)**

- `npm run dev`: development server
- `npm test` and `npm run test:coverage`: component and integration tests
- `npm run typecheck`, `npm run lint`: code quality
- `npm run build` then `npm run preview`: the production build (`dist/`)

## 4. Testing the API with Postman

1. In Postman, import `postman/RecipientManagement.postman_collection.json` and
   `postman/local.postman_environment.json`.
2. Select the **local** environment.
3. Run **Auth → Login (admin) - saves token** first. It stores the token for every other request.
4. Run **Recipients → Create recipient**. It stores `recipientId`, which later requests use.
5. For **Imports**, choose a file under *Body → form-data → file*. Sample files are in
   `backend/tests/fixtures/`.
6. To run everything at once, use **Run collection** (the Collection Runner).

## 5. Manual end-to-end checklist

Sign in as the **admin** first.

- [ ] The dashboard shows 4 cards and the sidebar shows 5 links.
- [ ] **Recipients:** the list shows 10 per page. The page number is in the URL, and Next/Previous work.
- [ ] Typing in search waits until you stop typing, then filters by name or email. The URL gets `?search=`.
- [ ] Filtering by tag "vip" and a date range works. **Clear filters** resets everything.
- [ ] **New recipient:** an empty submit shows field errors, and a duplicate email shows "already exists" under Email.
- [ ] The details page shows the data, consent switches and delivery history. **Edit** sends only the changed fields.
- [ ] **Delete** asks for confirmation. The recipient disappears from the list, and its delivery history is kept.
- [ ] **Import:** uploading `backend/tests/fixtures/recipients-mixed.csv` reports "2 imported, 3 failed" with row reasons.
  A `.txt` file is rejected before uploading.
- [ ] **Send message:** with SMS, recipients without a phone are "failed", and recipients opted out of SMS are "skipped".
- [ ] **Delivery logs:** every attempt is listed and can be filtered by channel and status.
- [ ] Reloading the page keeps you logged in. **Log out** returns you to the login page.

Then sign in as the **viewer**:

- [ ] Import and Send message are not in the sidebar, and there are no New, Edit or Delete buttons.
- [ ] Opening http://localhost:5173/import directly shows "You don't have access to this page".
- [ ] The consent switches are read-only.

## 6. Following the build step by step (git history)

The project was built phase by phase, as in `docs/DEVELOPMENT_ROADMAP.md`. Each phase is one
commit, and every SOLID "before → after" has its own tag.

```bash
git log --oneline --decorate        # every phase, oldest at the bottom
git tag -l "step*"                  # the SOLID milestones
git show --stat <commit>            # what one phase changed
git checkout step0                  # look at the code as it was (then: git checkout main)
```

**SOLID milestones and the diff to study for each**

- `step0`: the fat recipient controller (the "before" for everything)
- `step1`: SRP, splitting into validation, controller, service and repository. Run `git diff step0 step1`.
- `step2`: DIP, with repository interfaces, in-memory fakes and unit tests. Run `git diff step1 step2`.
- `step3a` → `step3b`: OCP, from a `switch` on file type to an `Importer` interface and registry. Run `git diff step3a step3b`.
  `git log --oneline step3a..step3b -- backend/src/modules/import/import.service.ts` shows that adding JSON did not touch the service.
- `step4a` → `step4b`: LSP. A bad `ExcelImporter` passes the type check but breaks at runtime:
  at `step4a`, two tests fail **on purpose**. Run `git diff step4a step4b`.
- `step5`: pluggable email and SMS senders plus delivery logs. Run `git diff step4b step5`.
- `step6a` → `step6b`: ISP, from a fat `IRecipientService` to `RecipientFinder`, `ConsentChecker` and `RoleReader`.
  A formatting-only commit sits between the two tags, so `git diff step6b~1 step6b` shows only the ISP change.
- `step7`: seed data, transactions, security and production readiness.

**Where the code differs from the roadmap**

The code follows the roadmap, with these differences. The handbook documents themselves were not changed.

- **Git granularity:** there is one commit per phase rather than one per step, plus every milestone
  tag. Phase 23 has three commits so the OCP lesson shows clearly.
- **Test helper:** `backend/tests/helpers/authHelper.ts` was added at Phase 11 rather than Step 223,
  to avoid repeating the same login code in every test.
- **Error handler:** it now reads and discards any unread request body before replying. Without
  this, a client could see "connection reset" instead of a 401, 403, 413 or 415 on file uploads.
- **xlsx package:** `xlsx` is installed from the official SheetJS CDN, because the npm registry
  copy is outdated and has security advisories.
- **README:** the brief keeps its name `readme.md`, and this guide is a separate file. Windows
  treats `readme.md` and `README.md` as the same file, so a second README was not possible.

## 7. Optional: MongoDB transactions (Step 230)

Bulk imports run inside a transaction **when the database supports it**. A plain local MongoDB
server doesn't, so the import runs without one; the server logs say which mode is active. To try
transactions locally:

1. Start MongoDB as a replica set: `mongod --replSet rs0`. For the Windows service, add
   `replication: { replSetName: rs0 }` to `mongod.cfg`.
2. Run `rs.initiate()` once in `mongosh`.
3. Set `MONGO_URI=mongodb://127.0.0.1:27017/recipient_management?replicaSet=rs0`.

## 8. Troubleshooting

- **"Invalid environment variables" when starting the backend.** Check `backend/.env`.
  `JWT_SECRET` must be at least 32 characters.
- **Login works in Postman but not in the browser.** `CORS_ORIGIN` in `backend/.env` must be
  `http://localhost:5173`.
- **The first `npm test` is slow.** `mongodb-memory-server` downloads a MongoDB binary once and caches it.
- **"Too many login attempts".** The login is limited to 10 attempts per 15 minutes per IP.
  Restart the backend to reset it during development.
