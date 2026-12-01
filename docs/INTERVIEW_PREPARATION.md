# Interview Preparation: Recipient Management System

This document helps you talk about **your** project in interviews. Every answer refers to the
Recipient Management System: real file names, step numbers and git tags. Interviewers do not want
textbook definitions. They want to hear what you built, why you built it that way, and what you would
change.

How to use it:

- Read one topic per day. Say each answer out loud in your own words.
- Open the file or step mentioned in the answer and check that you can show it.
- Use the "Follow-up" lines to prepare for the next question the interviewer will probably ask.
- Do not memorize word for word. Remember the **example** and the **reason**.

All answers are written in first person, in simple English, as you would speak them.

---

## 1. Presenting the project

### The 60-second version

> "I built a Recipient Management System with the MERN stack and strict TypeScript. Admins and viewers
> log in with JWT. Admins can create, edit and soft-delete recipients, import them from CSV, Excel or
> JSON, and send email or SMS messages through mock senders. Every send attempt is saved as a delivery
> log, and each recipient can opt out per channel. The list supports search with debouncing, filters
> and pagination, all stored in the URL.
>
> The backend is feature-based: each module has routes, controller, service and repository, wired by
> hand in its `index.ts`. I learned SOLID by refactoring: I tagged every before and after in git, for
> example `step0` for a fat controller and `step1` after splitting it. The project has Jest and
> Supertest tests on the backend with `mongodb-memory-server`, and Vitest with React Testing Library
> on the frontend."

### The 3-minute version

> "The project is a Recipient Management System: a small CRM-like tool to manage people we send
> messages to.
>
> **Features.** Users are seeded — an admin and a viewer — and log in with email and password. The
> login returns a JWT that the React app stores and sends with an Axios interceptor. Admins manage
> recipients: create, edit, soft delete. The list has server-side search with a debounced input,
> filtering by tag and date range, and offset pagination. Admins can bulk-import recipients from CSV,
> Excel or JSON, and the result shows something like '45 imported, 3 failed (row 7: invalid email)'.
> They can send email or SMS messages; the senders are mocks that log to the console and return a fake
> message id. Every attempt is stored as a delivery log with status sent, failed or skipped. Skipped
> happens when the recipient opted out of that channel.
>
> **Architecture.** Frontend: React with Vite, Tailwind, React Router, React Hook Form with Zod, an
> `AuthContext`, custom hooks like `useRecipients` and `useDebounce`, and one typed API module per
> feature. No component imports axios. Backend: Express with feature modules — auth, recipient,
> import, channel, delivery, consent. Requests go through middleware — authenticate, requireRole,
> validate with Zod — then a thin controller, a service with the business rules, and a repository that
> hides Mongoose. Errors are thrown as `ApiError` and formatted by one central error handler.
>
> **How I built it.** I deliberately started simple. Recipient CRUD first lived in one fat controller,
> tagged `step0`. Then I applied each SOLID principle as a refactor with its own git tag: SRP split the
> controller, DIP added a repository interface so I could unit-test the service with an in-memory fake,
> OCP replaced a switch on file type with an importer registry, LSP made every importer honor the same
> contract, and ISP replaced a fat service dependency with small `ConsentChecker` and `RoleReader`
> interfaces.
>
> **Quality.** I wrote tests right after each feature: unit tests with fakes, integration tests with
> Supertest and an in-memory MongoDB, and component tests with Vitest. At the end I added helmet, rate
> limiting on login, indexes checked with `explain()`, route-level code splitting, and production builds.
>
> If I had more time, I would add refresh tokens in an httpOnly cookie and Playwright end-to-end tests."

---

## 2. MERN architecture

### Q: Can you describe the overall architecture?

Two separate apps in one repository: `frontend/` (React + Vite) and `backend/` (Express + Mongoose),
with no monorepo tooling. The React app calls the API at `VITE_API_URL` (`http://localhost:5000/api`).
The backend is feature-based: `src/modules/{auth,recipient,import,channel,delivery,consent}` plus
`src/shared` for middlewares, utils, config and types. Inside a module the flow is routes → middleware →
controller → service → repository → Mongoose → MongoDB.

Follow-up: Why feature-based and not layer-based? → See the next question.

### Q: Why did you organize the backend by feature instead of by layer?

With folders like `controllers/` and `services/`, one feature is spread over many folders. In my
project everything about recipients is in `modules/recipient/`. Each module exposes only what others
need through its `index.ts`, and a module never imports another module's Mongoose model. For example
the channel module loads recipients through the recipient module's public service, not through `RecipientModel`.

### Q: Walk me through what happens when a user clicks "Save" on the create-recipient form.

React Hook Form validates with the Zod schema in `validation/recipient.schema.ts`. On submit,
`createRecipient()` in `api/recipients.api.ts` posts to `/api/recipients`; the Axios interceptor adds
the Bearer token. Express runs CORS, JSON parsing, `authenticate`, `requireRole` (admin only from Step
211), `validate({ body })`, then the controller calls `RecipientService.create`, which checks for a
duplicate email and calls the repository. The response is `{ success: true, data }` with 201, and the
UI shows a toast and navigates to the list (Step 111).

### Q: Why did you split `app.ts` and `server.ts`?

`app.ts` creates and exports the Express app without listening. `server.ts` connects to MongoDB and
then calls `listen`. That way Supertest can import the app in tests without opening a port (Step 38),
and the server never accepts traffic before the database is connected (Step 43).

### Q: How do frontend and backend share types?

I keep it simple: the DTO types are defined in `frontend/src/types` (for example `recipient.types.ts`
and `api.types.ts` with `ApiResponse<T>` and `Paginated<T>`), mirroring `backend/src/shared/types/common.ts`.
No type-sharing tooling. The risk is drift, so my integration tests and the typed API modules catch mismatches early.

Follow-up: How would you remove duplication? → A shared package or generating types from an OpenAPI
spec, but that was out of scope.

### Q: What does your API response envelope look like and why?

Every response is either `{ success: true, data }` or `{ success: false, error: { code, message, details? } }`.
The `ApiResponse<T>` union in `common.ts` makes it type-safe. The frontend's `api/*.api.ts` modules
unwrap `data`, and `api/errors.ts` turns errors into messages. A stable `code` like `DUPLICATE_EMAIL`
lets the form map a 409 to the email field (Step 110).

### Q: Where does business logic live, and where does it not?

In services: `recipient.service.ts` owns the duplicate-email rule, soft delete and pagination meta;
`channel.service.ts` owns consent checks and delivery logging. Controllers only translate HTTP.
Repositories only talk to the database. On the frontend, logic lives in hooks like `useRecipients`
and `useLoginForm`, not in JSX.

### Q: How is dependency wiring done without a DI framework?

Each module's `index.ts` is its composition root. For example in the recipient module I create
`MongoRecipientRepository`, pass it into `RecipientService`, pass that into the controller, and export
the router. It is four lines, easy to read and easy to explain. A DI container would be overkill here.

### Q: What would you change if the app had to scale to many users?

Run several Node instances behind a load balancer (JWT is stateless, so that is easy), move message
sending to a background job queue instead of doing it in the request, switch to cursor pagination for
big lists, add caching for distinct tags, and use a MongoDB replica set, which I already needed for
transactions in Step 230.

---

## 3. React

### Q: How did you structure the React app?

Folders by role: `pages/`, `components/ui` (reusable: `Button`, `TextInput`, `Table`, `Pagination`),
`components/recipients`, `layouts/` (`AuthLayout`, `AppLayout`), `hooks/`, `context/`, `api/`,
`routes/`, `types/`, `validation/`. Pages compose; components render; hooks hold logic; API modules
hold HTTP.

### Q: How do you manage state?

Local state with `useState` for UI things like the mobile menu. Server data through custom hooks like
`useRecipients` and `useRecipient`. Global auth state in `AuthContext` (user, token, status). List
state — page, search, tag, dates — lives in the URL with `useSearchParams`, so the URL is the single
source of truth (Step 141). I did not need Redux.

Follow-up: Why the URL? → Reload, back button and sharing a link all keep the same list view.

### Q: Why did you use Context for auth but not for recipients?

Auth is needed almost everywhere and changes rarely, which fits Context. Recipient data is page-specific
and changes often; putting it in Context would re-render unrelated parts of the tree. So it stays in
hooks owned by the pages.

### Q: Explain your `useDebounce` hook.

It is in `hooks/useDebounce.ts` (Step 134). It takes a value and a delay, sets a `setTimeout` in a
`useEffect`, and clears it in the cleanup, so the debounced value only updates after the user stops
typing for 300 ms or so. I tested it with Vitest fake timers. Then `useRecipients` uses the debounced
search, not the raw input, so we don't call the API on every keystroke.

### Q: How did you handle race conditions in search?

In Step 136. If I type "an" and then "ann", the first request could come back last and overwrite the
newer results. In `useRecipients` I create an `AbortController` in the effect, pass its `signal` to
`listRecipients`, and abort in the cleanup. Aborted requests are ignored, so only the latest response
is shown.

### Q: How do forms work in your project?

React Hook Form with `zodResolver` and the schemas in `validation/auth.schema.ts` and
`validation/recipient.schema.ts`. Types come from `z.infer`. I first wrote validation by hand (Steps
24–27) so I understood what the library does, then moved to RHF in Step 28. The custom `TagInput` is
connected with RHF's `Controller`.

### Q: How do you show loading, empty and error states?

Every data hook returns `status`, `data` and `error`. Pages render `Spinner`, `EmptyState` or `Alert`
accordingly (Step 116). Buttons get `disabled` while submitting to prevent double submits (Step 29).

### Q: When do you use `useMemo` and `useCallback`?

Only when there is a reason: a stable function passed to a memoized child, or a dependency of an
effect, or an expensive computation. In Step 137 I reviewed the search code and removed some
memoization that did nothing. In Step 233 I reviewed again with the profiler. Memoizing everything adds
complexity and its own cost.

### Q: How are protected routes implemented?

`routes/ProtectedRoute.tsx` checks `useAuth().status`. While loading it shows a spinner; if anonymous
it renders `<Navigate to="/login" state={{ from: location }} replace />`. `PublicOnlyRoute` keeps logged-in
users away from `/login`, and `RequireRole` protects admin pages like `/import` (Step 212).

### Q: How do you restore the session after a page reload?

In `AuthProvider` (Step 75), if a token exists in `localStorage` under `rms_token`, I call `GET
/api/auth/me` in a `useEffect`. Success sets the user and status `authenticated`; a 401 clears the
token. While this runs the status is `loading`, so `ProtectedRoute` does not redirect too early.

---

## 4. Node.js

### Q: Why Node.js for this backend?

The work is mostly I/O: database queries, file parsing, (mock) sending. Node's event loop handles many
concurrent I/O operations well with one thread. And using TypeScript on both sides lets me reuse the
same mental model and similar types.

### Q: How does the event loop affect your code?

Anything CPU-heavy blocks every request. In my project the risky part is parsing a big Excel file with
`xlsx` in `ExcelImporter`. That is why I limit uploads to `MAX_UPLOAD_MB` (default 2) in Step 175. For
bigger files I would move parsing to a worker thread or a background job.

### Q: How do you handle async errors?

All handlers are `async`. I wrap them with `asyncHandler` (Step 158), which catches a rejected promise
and calls `next(err)`, so the central `errorHandler` formats it. Services throw `ApiError` with a status
and code. I never leave a promise unhandled.

### Q: How do you manage configuration?

`dotenv` loads `.env`, then `src/shared/config/index.ts` validates it with Zod (Step 42): `NODE_ENV`,
`PORT`, `MONGO_URI`, `JWT_SECRET` (at least 32 characters), `JWT_EXPIRES_IN`, `CORS_ORIGIN`,
`MAX_UPLOAD_MB`. If something is missing the app fails fast at startup instead of failing later on a
request. `.env.example` documents the variables; the real `.env` is git-ignored.

### Q: How did you work with files and buffers?

Multer uses memory storage (Step 175), so `req.file.buffer` is a `Buffer`. Each importer implements
`parse(buffer: Buffer): Promise<ImportResult>`. CSV converts the buffer to a UTF-8 string for
`csv-parse`; Excel passes the buffer to `xlsx`; JSON uses `JSON.parse`. Nothing is written to disk.

### Q: CommonJS or ES modules, and why?

I chose CommonJS for the backend `tsconfig` (Step 35) because Jest with ts-jest works with it without
extra configuration. It is a pragmatic choice for learning. For a new production service I would
consider native ES modules.

### Q: How do you run the backend in development and production?

Development: `npm run dev` runs `tsx watch src/server.ts`. Production: `npm run build` compiles with
`tsc` into `dist/`, and `npm start` runs `node dist/server.js` with `NODE_ENV=production` (Step 235).

### Q: How do you generate the fake message ids?

The mock senders use `crypto.randomUUID()` from Node's built-in `crypto` module (Steps 196–197). No
extra dependency is needed.

### Q: How do you shut down cleanly?

`server.ts` connects with `connectDatabase()` before listening; `disconnectDatabase()` in
`shared/db/connect.ts` is used by tests and on shutdown signals, so open connections do not keep the
process alive.

---

## 5. Express

### Q: What middleware do you use and in what order?

In `app.ts`: `helmet` (Step 231), `cors` with `CORS_ORIGIN`, `express.json` with a size limit, the
request logger, then the routers under `/api`, then `notFoundHandler`, then `errorHandler` last. Order
matters: the error handler must be registered after the routes, and the body parser before them.

### Q: What does a typical route look like?

`router.patch("/:id", authenticate, requireAdmin, validate({ params: idParamsSchema, body: updateRecipientSchema }), asyncHandler(controller.update))`.
Each piece has one job: who are you, are you allowed, is the input valid, then do the work.

### Q: How does your `validate` middleware work?

`validate({ body?, query?, params? })` in `shared/middlewares/validate.ts` (Step 160) runs each Zod
schema, replaces the request part with the parsed value (so coerced numbers and defaults are applied),
or passes the `ZodError` to `next`. The error handler turns it into 400 `VALIDATION_ERROR` with details.

### Q: How does centralized error handling work?

It came in two stages. Step 44 added a basic `notFoundHandler` and a catch-all 500. Step 159 upgraded
`errorHandler.ts`: `ApiError` uses its own status and code, `ZodError` → 400, Mongo duplicate key 11000
→ 409 `DUPLICATE_EMAIL`, `CastError` → 400. Anything else → 500 `INTERNAL_ERROR`, and in production the
stack trace is never sent to the client.

### Q: Why do you need `asyncHandler`?

Express 4 does not catch rejected promises from async handlers. Without it, a thrown error inside an
`async` controller becomes an unhandled rejection and the request hangs. `asyncHandler` forwards it to
`next`. It also removed the try/catch blocks the `step0` controller had in every handler.

### Q: How did you type `req.user`?

With declaration merging in `src/shared/types/express.d.ts` (Step 69): I extend `Express.Request` with
an optional `user?: { id: string; role: Role }`. The `authenticate` middleware sets it after verifying
the JWT. Handlers that run after `authenticate` can trust it, and others must check it.

### Q: How is the file upload endpoint built?

`POST /api/imports/recipients` uses `upload.single("file")` from `shared/middlewares/upload.ts`
(Step 175): memory storage, size limit from `MAX_UPLOAD_MB` → 413 `FILE_TOO_LARGE`, and a file filter
for CSV, XLSX and JSON → 415 `UNSUPPORTED_FILE_TYPE`. Then the controller passes the buffer and file
type to `ImportService`.

### Q: How do you handle 404 for unknown routes versus unknown records?

Unknown routes hit `notFoundHandler` after all routers. Unknown records are handled in the service:
`RecipientService.getById` throws `ApiError(404, "NOT_FOUND")` when the record is missing **or**
soft-deleted (Step 143). An invalid ObjectId gives 400 before we even query.

### Q: How do you mount routes with path conflicts like `/recipients/tags` and `/recipients/:id`?

I register `GET /tags` before `GET /:id` in `recipient.routes.ts` (Step 140). Otherwise Express would
treat "tags" as an id and the ObjectId validation would return 400.

---

## 6. MongoDB

### Q: Why MongoDB for this project?

Recipients are documents with a flexible `tags` array; delivery logs are append-only records. Both fit
documents well. The relations are simple references (`recipientId`), with no complex joins.

### Q: How did you model consent?

A separate `Consent` collection with `recipientId`, `channel` and `optedIn`, plus a compound unique
index on `{ recipientId, channel }` (Step 216). It is an opt-out model: no record means opted in.
I kept it separate from the recipient so consent changes don't touch the recipient document and are easy to query.

Follow-up: Why not embed consent in the recipient? → Also valid; separate made the module boundary and
the `ConsentChecker` clean.

### Q: How is pagination implemented?

Offset pagination (Steps 123–125): `skip = (page - 1) * limit`, `limit` capped at 100. I run
`countDocuments` and `find` in `Promise.all` and return `{ items, page, limit, total, totalPages }`.

Follow-up: Problem with offset? → Large skips get slow and results can shift if data changes; cursor
pagination on `{ createdAt, _id }` fixes that.

### Q: How does search work?

Case-insensitive regex on name and email (Step 132). User input goes through `escapeRegex` first, so
characters like `.` or `(` are matched literally and cannot build a slow or broken pattern.

Follow-up: Does it use an index? → A non-anchored case-insensitive regex can't use an index well; for
large data I would use a text index or Atlas Search.

### Q: What indexes did you create and why?

Unique on `email` for recipients and users; compound `{ isDeleted: 1, createdAt: -1 }` because almost
every list query filters `isDeleted: false` and sorts by newest; an index on `tags` for the tag filter
and the distinct tags endpoint; compound unique `{ recipientId, channel }` on consents. I checked them
with `explain()` in Step 232.

### Q: How do you handle duplicate emails?

Two layers. The service checks `findByEmail` first for a friendly 409. But two requests can pass that
check at the same time, so the unique index is the real guarantee, and the error handler maps duplicate
key 11000 to 409 too (Steps 105 and 159).

### Q: Did you use transactions?

Optionally, in Step 230, for bulk import. Transactions need a replica set, so I documented starting
`mongod --replSet rs0` and running `rs.initiate()`. The code checks support and falls back to the
non-transactional `insertMany` if it is not available.

### Q: Why soft delete?

The brief requires it, and delivery logs reference recipients, so hard delete would leave orphan
history. Soft delete sets `isDeleted: true` and `deletedAt` (Step 152). The rule I chose: a
soft-deleted recipient still owns its email, so re-creating it returns 409. A second delete returns 404.

### Q: How does `insertMany` with `ordered: false` help imports?

With `ordered: false` (Step 180), MongoDB keeps inserting after one document fails, for example on a
duplicate email already in the database. I read the write errors and turn them into row errors, so
good rows are saved and bad rows are reported.

---

## 7. Mongoose

### Q: How do you hide `passwordHash`?

In `auth.model.ts` (Step 49) the field has `select: false` and the schema's `toJSON` transform removes it.
The repository explicitly selects it only in `findByEmailWithPassword` for login.

### Q: Why do your repositories return plain objects instead of documents?

`MongoRecipientRepository` uses `.lean()` and maps `_id` to `id`. Then the `RecipientRepository`
interface talks about a plain `Recipient` type, the in-memory fake can implement it honestly, and
Mongoose details don't leak into services. `lean()` is also faster.

### Q: What schema validation do you have, and isn't Zod enough?

Zod validates input at the API boundary. Mongoose validation (required, enum, regex, `lowercase`,
`trim`, `maxlength`) is the last line of defense for any write, including the seed script. The unique
index is not a validator; it is enforced by MongoDB.

### Q: How do you handle a `CastError`?

A bad id like `/api/recipients/123` would throw `CastError` in Mongoose. I validate ids with Zod in
`params` first (Step 143), and the error handler also maps `CastError` to 400 as a safety net.

### Q: How did you implement "find not deleted" consistently?

Inside `MongoRecipientRepository`, every read uses `{ isDeleted: false }` except `findByEmail`, which
intentionally includes soft-deleted records for the uniqueness rule. Keeping it in one class means no
controller can forget the filter.

### Q: How do you connect and disconnect?

`shared/db/connect.ts` exports `connectDatabase(uri)` and `disconnectDatabase()`. `server.ts` awaits
the connection before `listen`. Tests use `tests/helpers/testDb.ts` to start `mongodb-memory-server`,
connect, clear collections between tests and disconnect at the end.

### Q: How do you get distinct tags?

`RecipientModel.distinct("tags", { isDeleted: false })` behind a repository method, exposed as
`GET /api/recipients/tags` (Step 140). Tags are stored lowercased and trimmed, so there are no
case duplicates.

### Q: How do you update partially?

`PATCH` uses a partial Zod schema (Step 147). The service checks the duplicate email excluding the
record itself, then the repository uses `findOneAndUpdate({ _id, isDeleted: false }, { $set }, { new: true, runValidators: true })`.
`runValidators` matters because Mongoose does not run schema validators on updates by default.

---

## 8. TypeScript

### Q: Which strict settings did you use and why?

`strict: true` on both sides, plus `noUncheckedIndexedAccess` and `noUnusedLocals` on the frontend
(Step 10). `noUncheckedIndexedAccess` caught real bugs, for example `workbook.SheetNames[0]` can be
`undefined` in the Excel importer.

### Q: How do you avoid `any`?

Unknown input is typed `unknown` and narrowed. `api/errors.ts` has `getErrorMessage(error: unknown)`
that uses `axios.isAxiosError` and `instanceof Error`. Parsed CSV rows are `unknown` until Zod validates
them. ESLint forbids `any`.

### Q: How do you use Zod with TypeScript?

The schema is the single source of truth, and the type is derived: `type CreateRecipientInput =
z.infer<typeof createRecipientSchema>` in `recipient.validation.ts`. Validation and type never drift
apart. I do the same on the frontend in `validation/recipient.schema.ts`.

### Q: Interface or type alias — which did you use?

Interfaces for contracts that classes implement: `RecipientRepository`, `Importer`, `MessageSender`,
`ConsentChecker`, `RoleReader`. Type aliases for unions and computed types: `Channel = "email" | "sms"`,
`SendResult`, `ApiResponse<T>`, `z.infer` results.

### Q: Show me a generic you wrote.

`Paginated<T> { items: T[]; page; limit; total; totalPages }` in `common.ts`, used for recipients and
delivery logs. On the frontend `Table<T>` with `Column<T>` (Step 114), so each column's `render` gets a
correctly typed row.

### Q: What is a discriminated union in your project?

`SendResult = { status: "sent"; messageId: string } | { status: "failed"; error: string }`. TypeScript
only lets me read `messageId` after checking `status === "sent"`. The same pattern is `ApiResponse<T>`
with `success: true | false`.

### Q: How did you type `req.user`?

Declaration merging in `shared/types/express.d.ts` (Step 69), adding `user?: { id: string; role: Role }`
to Express's `Request`.

### Q: Why is `Record<FileType, Importer>` useful?

`FileType` is `"csv" | "xlsx" | "json"`. A `Record` over that union forces an entry for every member.
If I add `"xml"` to the union and forget the importer, the build fails (Step 188).

### Q: What can TypeScript NOT check for you?

Behavior. In `step4a` my bad `ExcelImporter` implemented `Importer` and compiled, but threw on bad rows
and returned a different shape behind `as unknown as ImportResult`. Types check shape; contracts and
tests check behavior (Steps 190–193). Also, types disappear at runtime, so external input still needs Zod.

---

## 9. REST API design

### Q: How did you design your endpoints?

Resources as nouns, HTTP verbs as actions: `GET/POST /api/recipients`, `GET/PATCH/DELETE
/api/recipients/:id`, sub-resources like `/api/recipients/:id/consents/:channel`. Actions that are not
CRUD got their own resource: `POST /api/imports/recipients` and `POST /api/messages/send`.

### Q: Why PATCH and not PUT for editing recipients?

The form can send only changed fields (Step 149), and the server validates a partial schema. That is
PATCH semantics. For consent I used `PUT /consents/:channel` with `{ optedIn }`, because it fully
replaces that one value and is idempotent.

### Q: Which status codes do you return?

200, 201 for create, 400 `VALIDATION_ERROR`, 401 `UNAUTHORIZED` / `INVALID_CREDENTIALS`, 403
`FORBIDDEN`, 404 `NOT_FOUND`, 409 `DUPLICATE_EMAIL`, 413 `FILE_TOO_LARGE`, 415 `UNSUPPORTED_FILE_TYPE`,
500 `INTERNAL_ERROR`.

### Q: What does DELETE return for an already deleted recipient?

404, because a soft-deleted recipient is treated as not existing for clients (Step 152). The state on
the server is the same after one or many calls, so it is still idempotent in effect.

### Q: How do you design list query parameters?

`?page=&limit=&search=&tag=&createdFrom=&createdTo=`, validated with `z.coerce` and defaults (page 1,
limit 10, max 100). Cross-field rule: `createdFrom` must be before or equal to `createdTo` (Step 139).
Unknown or invalid values give 400.

### Q: Why does bulk send return 200 with per-recipient results instead of an error?

Sending to 20 recipients is many small operations. Some may fail or be skipped. The request itself
succeeded, so I return `{ results: [{ recipientId, status, messageId?, error? }] }` (Step 199) and the UI
shows each result. Same idea for import: `{ importedCount, failedCount, errors }`.

### Q: How do you version the API?

Currently all routes are under `/api` with no version. If I needed breaking changes I would add
`/api/v1` and keep the old routes during a migration. I kept it out to avoid unused complexity.

### Q: How did you document and test the API manually?

A Postman collection `postman/RecipientManagement.postman_collection.json` with a `local` environment.
The login request saves the token with `pm.environment.set` (Step 56). In Step 227 I ran the whole
collection with the collection runner.

---

## 10. Authentication and JWT

### Q: How does login work end to end?

`POST /api/auth/login` with `{ email, password }`. Zod validates the body (400 if malformed). The
service finds the user with the password hash, runs `comparePassword` (bcrypt), and on success
`signAccessToken({ sub: userId, role })` in `shared/utils/jwt.ts`. Response: `{ token, user: { id, name, email, role } }`.

### Q: How do you avoid user enumeration?

Unknown email and wrong password return the same 401 `INVALID_CREDENTIALS` with the same message
(Step 54). I also added rate limiting on the login route in Step 231.

### Q: How are passwords stored?

Hashed with bcrypt in `shared/utils/password.ts` (`hashPassword` / `comparePassword`), with a salt
built into the hash. The field `passwordHash` is never returned by the API.

### Q: What's inside your JWT and why?

`{ sub: userId, role }` plus `iat` and `exp` (Step 53). `sub` identifies the user. The role is there for
convenience, but since `step6b` the backend reads the role fresh from the database with `RoleReader`,
so the token's role is not trusted for authorization.

### Q: How does the `authenticate` middleware work?

`shared/middlewares/auth.ts` (Step 70) reads `Authorization: Bearer <token>`, verifies the signature
and expiry with `verifyAccessToken`, and sets `req.user`. Missing header, bad signature, malformed or
expired token all return 401.

### Q: Where do you store the token on the client, and is that safe?

In `localStorage` under `rms_token`, which is simple for learning. The risk is XSS: any injected script
can read it. An httpOnly cookie protects against that but needs CSRF protection and CORS credentials.
I discuss the trade-off in Step 231. React escaping, no `dangerouslySetInnerHTML`, and helmet reduce
the XSS risk.

### Q: How does logout work?

Client-side only (Step 80): remove the token, clear `AuthContext`, navigate to `/login`. There is no
logout endpoint because access tokens are stateless.

Follow-up: So a stolen token works until it expires? → Yes. That's why `JWT_EXPIRES_IN` is short
(`1h`). Real revocation needs refresh tokens or a denylist.

### Q: How does the frontend react to an expired token?

The Axios response interceptor (Step 77) catches 401, clears the token and redirects to `/login`. It
skips this for the login request itself, to avoid redirect loops and to show "invalid credentials" normally.

### Q: How would you add refresh tokens?

Short access token in memory, long-lived refresh token in an httpOnly, secure, SameSite cookie, a
`/auth/refresh` endpoint that rotates refresh tokens and stores their hash so they can be revoked. It is
a bonus idea in `PRACTICE_TASKS.md`.

---

## 11. Authorization and roles

### Q: What is the difference between authentication and authorization in your app?

Authentication answers "who are you?" — the `authenticate` middleware, 401 if not. Authorization
answers "are you allowed?" — `requireRole`, 403 if not (Step 209).

### Q: How is `requireRole` implemented?

In Step 210 it was `requireRole("admin")` reading `req.user.role` from the token. In `step6b` (Step 221)
it receives a `RoleReader` and reads the role from the database: `requireRole(roleReader, "admin")`.
Viewer → 403; user not found → 401.

### Q: Which routes are admin-only?

From Step 211: create, update and delete recipients, imports, sending messages, and updating consent.
Viewers can read lists, details, delivery logs and consents.

### Q: Why read the role from the database on every request?

If an admin is demoted, a role in the token would stay valid until it expires. Reading fresh makes the
change immediate. The cost is one small query per protected write request, which is fine here.

### Q: How does the UI handle roles?

`usePermissions()` exposes `can(action)` (Step 212). Buttons like Edit and Delete are hidden when
`can` is false, and components receive narrow props like `canEdit`. `RequireRole` protects admin pages.

### Q: If you hide buttons, why do you still need backend checks?

Hiding is UX, not security. Anyone can call the API with Postman. The backend `requireRole` is the
real protection, and I test 403s in integration tests (Steps 211, 214).

### Q: How does the UI handle a 403?

Step 213: a friendly "You don't have permission" message. It does **not** log the user out, because
403 means "known but not allowed", unlike 401.

### Q: How would you add a manager role?

Extend the `Role` union, the seed, the allowed roles per route, and the rules in `usePermissions`.
Components don't change because they only see `canEdit`-style props. It is Practice Task 3.

---

## 12. SOLID

### Q: Which SOLID principles did you apply, and how can I see them?

All five, each as a before → after git tag: SRP `step0`→`step1`, DIP `step1`→`step2`, OCP
`step3a`→`step3b`, LSP `step4a`→`step4b`, ISP `step6a`→`step6b`. `git diff step0 step1` shows the SRP
refactor, and so on. Details are in `docs/SOLID_NOTES.md`.

### Q: Give me an SRP example.

The `step0` recipient controller had Zod schemas, Mongoose calls, the duplicate rule, pagination math
and error JSON together. In `step1` I split it into `validate` middleware + `recipient.validation.ts`,
a thin controller, `RecipientService` and a repository, plus a central error handler.

### Q: Give me a DIP example.

`RecipientService` used to do `new RecipientRepository()`. In `step2` it receives a
`RecipientRepository` interface in its constructor, `MongoRecipientRepository` implements it, and
`index.ts` wires them. Tests inject `InMemoryRecipientRepository`.

### Q: Give me an OCP example.

The import service had a switch on file type (`step3a`). Now it uses a `Record<FileType, Importer>`
registry, and I added `JsonImporter` without editing `import.service.ts` (`step3b`). Senders work the
same way.

### Q: Give me an LSP example.

The `step4a` `ExcelImporter` compiled but threw on bad rows and returned a different shape behind a
cast, which crashed the service. In `step4b` all importers honor a documented contract — never throw
for a bad row, every row lands in `valid` or `errors` — checked by a shared contract test suite.

### Q: Give me an ISP example.

In `step6a` the channel service depended on a 12-method `IRecipientService` to check consent, so the
fake needed 12 methods. In `step6b` it depends on `ConsentChecker.isOptedIn`, a one-method interface,
and `requireRole` depends on `RoleReader`.

### Q: Did you apply SOLID on the frontend?

Yes: LSP `Button` forwarding native props (Step 22), SRP `useLoginForm`/`LoginForm` (Step 32), DIP
`useAuth()` (Step 83) and API modules (Step 172), OCP `FormField` (Step 100) and `Table<T>` columns
(Step 114), ISP `usePermissions` and narrow props (Step 212).

### Q: Did you ever decide NOT to apply a principle?

Yes. Auth was built simply in Phase 6 with no service or repository, because there was no problem yet;
I refactored it in Steps 164 and 171. And `hashPassword` / `signAccessToken` stay plain functions — an
interface would add ceremony without benefit.

### Q: Doesn't SOLID make the code over-engineered?

It can. That is why I always showed the problem first — a fat controller, a growing switch, a giant
fake — and only then added the abstraction. Each abstraction in my project has a test or a second
implementation that justifies it.

---

## 13. Design patterns used

### Q: Where did you use the Repository pattern?

`RecipientRepository`, `UserRepository`, `DeliveryRepository` and `ConsentRepository`: interfaces in
each module's `*.repository.ts` with Mongo implementations, and in-memory fakes in `backend/tests/fakes/`.
Services never touch Mongoose.

### Q: Where did you use the Strategy pattern?

Importers and senders. Each `Importer` is a strategy for parsing one file type, and each
`MessageSender` is a strategy for one channel. The service picks one at runtime by key.

### Q: What is a registry and why use it?

A plain object that maps a key to a strategy: `Record<FileType, Importer>` and
`Record<Channel, MessageSender>`, built in the module's `index.ts`. It replaces the switch, and the
`Record` type forces completeness.

### Q: How did you do Dependency Injection?

Constructor injection, wired by hand in each module's `index.ts`. For example
`new ChannelService(recipientService, consentChecker, senders, deliveryRepository)`. No container.

### Q: Where is the middleware chain (Chain of Responsibility)?

Express middleware: `authenticate` → `requireRole` → `validate` → `asyncHandler(controller)`. Each link
either handles the request (by responding or passing an error) or calls `next()`. The error handler is
the end of the chain for errors.

### Q: Are the senders adapters?

Kind of. `EmailSender` and `SmsSender` adapt a provider to my own `MessageSender` interface. Today they
are mocks, but a real `SendGridEmailSender` would translate my `send(to, message)` into the provider's
SDK call and its errors into `SendResult`. That's the Adapter pattern.

### Q: Did you use any factory?

Small ones. `requireRole(roleReader, ...roles)` is a factory function that returns middleware, and so
is `validate({ body, query, params })`. `createRecipientRouter(controller)` builds a router from its
dependencies. The importer registry also acts as a simple factory lookup.

### Q: What about the Composite pattern?

Not in the main code, but Practice Task 10 suggests a composite `ConsentChecker` that combines several
rules (per-channel opt-out, quiet hours) behind the same interface.

### Q: Which React patterns did you use?

Custom hooks for logic (`useRecipients`, `useDebounce`), Context + Provider for auth and toasts,
render props in `FormField`, configuration-driven components with `Table<T>` columns, and container vs
presentational split with `useLoginForm` and `LoginForm`.

---

## 14. Testing

### Q: What is your testing strategy?

Tests right after each feature, following the pyramid (Step 222): many fast unit tests with fakes,
integration tests for every endpoint with Supertest, component tests with Vitest and React Testing
Library, and a manual end-to-end checklist plus the Postman runner (Step 227).

### Q: How do you unit-test services without a database?

Thanks to DIP. `recipient.service.test.ts` injects `InMemoryRecipientRepository`. Tests like
`it("throws DUPLICATE_EMAIL when the email is already used")` run in milliseconds (Step 170).

### Q: What is the difference between a fake and a mock in your project?

A fake is a working lightweight implementation: `InMemoryRecipientRepository`, `FakeSender`,
`FakeConsentChecker`. A mock records calls and returns canned values: `vi.mock("../api/recipients.api")`
on the frontend. I prefer fakes for backend logic because tests check results, not call sequences.

### Q: How do your integration tests work?

Supertest calls the exported app from `app.ts`. `tests/helpers/testDb.ts` starts `mongodb-memory-server`,
so tests never touch the dev database. `authHelper.ts` gives `getAdminToken()` and `getViewerToken()`,
and `factories.ts` creates test data (Step 223).

### Q: Why `mongodb-memory-server`?

It runs a real MongoDB in memory, so unique indexes, `insertMany` and queries behave like production,
but every test run is isolated and needs no setup. It is the only extra test dependency (Step 55).

### Q: How do you test React components?

Vitest + RTL + `user-event` + `jest-dom` in jsdom. I test behavior the user sees:
`it("shows an error for an invalid email")`, `it("disables the button while submitting")`. API modules
are mocked with `vi.mock`. I query by role and label, not by class names.

### Q: How do you test time-based code?

Fake timers: `vi.useFakeTimers()` and `vi.advanceTimersByTime(300)` in `useDebounce.test.ts`
(Step 134). No real waiting, no flaky tests.

### Q: What is a contract test in your project?

A shared suite for the `Importer` interface (Step 192). The same tests — doesn't throw on bad rows,
every row accounted for, row numbers match the file, empty file → empty result — run against CSV,
Excel and JSON importers. It's how I check LSP.

### Q: How do you measure coverage?

`jest --coverage` and `vitest --coverage` (Step 228). I treat thresholds as goals, not hard gates,
because high coverage of trivial code is less useful than good tests of the rules.

### Q: Why no Playwright or Cypress?

They are not in the required stack. I cover end to end with API integration suites, frontend
integration tests for the list (Step 226), the Postman runner and a written UI checklist. Adding
Playwright is my next step.

---

## 15. Performance

### Q: What did you do for database performance?

Indexes for real queries (`{ isDeleted, createdAt }`, `tags`, unique `email`), checked with `explain()`;
`lean()` for reads; projection to return only needed fields; `countDocuments` and `find` in parallel
with `Promise.all` (Steps 125, 232).

### Q: How did you reduce API calls from the search box?

Debouncing with `useDebounce` (Step 134), and aborting outdated requests with `AbortController`
(Step 136). Typing "anna" sends one request instead of four.

### Q: What frontend optimizations did you do?

Route-level code splitting with `React.lazy` and `Suspense` (Step 233), so the Import and SendMessage
pages are not in the first bundle. I reviewed memoization and checked the bundle size after `vite build`.

### Q: How would bulk sending scale?

Today `POST /api/messages/send` loops in the request, limited to 100 recipients (Step 199). For more, I
would enqueue jobs and return 202 Accepted, and the delivery logs page would show progress.

### Q: How do you keep large imports from hurting the server?

The upload limit (`MAX_UPLOAD_MB`, default 2), memory storage only for small files, and `insertMany`
with `ordered: false` instead of one insert per row. For larger files: streaming parsing and a worker.

### Q: Why is offset pagination a performance concern?

`skip(10000)` still walks through 10,000 entries. For deep pages I'd use cursor pagination with
`createdAt` and `_id`. For this app's size offset is fine and simpler for page numbers.

### Q: How does the distinct tags endpoint scale?

`distinct("tags")` with the tags index is fast for thousands of recipients. For bigger data I'd cache
it for a short time or maintain a tags collection.

### Q: Did you profile anything?

The React DevTools profiler in Step 233 and `explain("executionStats")` in Step 232 to confirm index
use (`IXSCAN` instead of `COLLSCAN`).

---

## 16. Security

### Q: What security measures did you add?

`helmet` for security headers, `express-rate-limit` on login, strict CORS with `CORS_ORIGIN`, body and
upload size limits, bcrypt password hashing, JWT with a secret of at least 32 characters, Zod
validation on every input, no stack traces in production 500s (Step 231).

### Q: Why only helmet and express-rate-limit as new dependencies?

They solve real problems with little code: missing security headers and brute-force login attempts.
Everything else I could do with existing tools. I justified both in Step 231.

### Q: How do you prevent NoSQL injection?

Zod validates and types every input, so a body like `{ "email": { "$gt": "" } }` fails because email
must be a string. Search input goes through `escapeRegex`. I never pass raw `req.query` into a Mongo filter.

### Q: How do you protect file uploads?

Memory storage, size limit (413), allowed types only (415), and parsing in importers that treat content
as untrusted `unknown`. Files are never executed or saved to disk.

### Q: How do you handle CORS?

`cors({ origin: config.CORS_ORIGIN })` allows only the frontend origin (`http://localhost:5173` in dev).
I learned how preflight requests work in Step 58.

### Q: What about secrets?

`.env` is git-ignored, `.env.example` has placeholders only, and Zod enforces a strong `JWT_SECRET` at
startup (Step 42). Each environment has its own values (Step 235).

### Q: What information do your errors leak?

Production 500s return a generic `INTERNAL_ERROR` message; details are only logged. Login errors are
identical for unknown email and wrong password, so attackers cannot enumerate users.

### Q: What would you improve for security next?

httpOnly cookie with refresh tokens instead of `localStorage`, CSRF protection that comes with it,
account lockout or progressive delays, audit logs for admin actions, and dependency scanning in CI.

---

## 17. Tricky follow-ups

### Q: What happens if two admins create the same email at the same time?

Both may pass the `findByEmail` check, but the unique index rejects the second insert with error 11000,
and the error handler maps it to 409 `DUPLICATE_EMAIL`. The check is for a nice message; the index is
the guarantee.

### Q: Your senders are mocks. How do you know the design works with a real provider?

The `MessageSender` interface and the LSP contract (never throw for bad data, return `SendResult`)
are what a real adapter must honor. A real sender would catch provider errors and return
`{ status: "failed", error }`. `channel.service.ts` would not change.

### Q: Why is the role in the JWT if you read it from the database anyway?

It is still handy for the frontend after login and for logging. Authorization decisions on the server
use the fresh role since Step 221. I could remove it from the token, but it does no harm because it is not trusted.

### Q: What happens to delivery logs when a recipient is soft-deleted?

They stay, which is one reason I chose soft delete. The history still points to an existing document.

### Q: An import has 1,000 rows and 3 bad ones. What does the user see?

"997 imported, 3 failed" plus each bad row with its number and reason, for example "row 7: invalid
email". Bad rows never stop the good ones, thanks to the importer contract and `ordered: false`.

### Q: What if the import partially fails at the database level halfway?

Without a transaction, rows inserted before the failure stay. With the optional transaction from Step
230, the import is all-or-nothing for database errors, but row validation errors are still reported,
not thrown.

### Q: Why didn't you use Redux or React Query?

The brief limits the stack, and my state needs were small: Context for auth, hooks for data, URL for
list state. Writing `useRecipients` myself taught me loading states, cleanup and race conditions. In a
bigger app I would use React Query for caching and refetching.

### Q: Your `useRecipients` effect runs twice in development. Is that a bug?

No, React StrictMode mounts, unmounts and remounts components in development to reveal missing
cleanup. My cleanup aborts the first request with `AbortController`, so it is harmless.

### Q: How do you know your refactors didn't break anything?

Every refactor step ran the existing tests before and after. For example the integration tests from
Step 107 passed unchanged at `step0` and at `step1`. And each tag lets me compare with `git diff`.

### Q: What was the hardest bug?

Pick a real one when you finish the project. Good candidates: the search race condition fixed with
`AbortController` (Step 136), the 401 interceptor redirect loop on the login request (Step 77), or the
off-by-one row numbers in imports (header offset, Step 179).

### Q: If you started again, what would you do differently?

I'd keep the same learning order, but in a real project I'd add OpenAPI documentation earlier to share
types between frontend and backend, use httpOnly cookies from the start, and add Playwright for the main journeys.

---

## 18. Questions to ask the interviewer

- How is your backend organized: by feature or by layer? How do modules talk to each other?
- How do you balance clean architecture with delivery speed? When do you add abstractions?
- What does your testing pyramid look like? Do you use fakes, mocks or test containers?
- How do you handle authentication: JWT, sessions, or a provider? Where are tokens stored?
- How do you review pull requests, and what makes a PR easy to review for your team?
- What does a new developer's first month look like?
- What is the biggest technical challenge the team is facing right now?
- How do you handle database migrations and indexes in production?
- How are background jobs (emails, notifications) handled in your system?
- What would success look like for this role after six months?

---

## 19. Whiteboard walkthroughs

Practice drawing each flow on paper. Name the files as you draw.

### Login flow

1. User types email and password in `LoginForm` (logic in `useLoginForm`).
2. Zod validates on the client (`validation/auth.schema.ts`).
3. `login()` in `api/auth.api.ts` posts to `/api/auth/login`.
4. Express: `cors` → `express.json` → `validate({ body: loginSchema })` → `AuthController.login`.
5. `AuthService` → `UserRepository.findByEmailWithPassword` → `comparePassword` → `signAccessToken`.
6. Response `{ token, user }` → `AuthProvider` stores `rms_token` and the user → navigate to `/` (or `state.from`).

```mermaid
sequenceDiagram
    participant U as User
    participant R as React (LoginForm/useLoginForm)
    participant A as api/auth.api.ts
    participant E as Express (validate)
    participant C as AuthController
    participant S as AuthService
    participant Repo as UserRepository
    participant DB as MongoDB
    U->>R: submit email + password
    R->>R: Zod validation
    R->>A: login(values)
    A->>E: POST /api/auth/login
    E->>C: valid body
    C->>S: login(email, password)
    S->>Repo: findByEmailWithPassword(email)
    Repo->>DB: findOne({ email }).select("+passwordHash")
    DB-->>Repo: user or null
    Repo-->>S: user or null
    S->>S: comparePassword, signAccessToken({ sub, role })
    S-->>C: { token, user }
    C-->>A: 200 { success: true, data }
    A-->>R: { token, user }
    R->>R: AuthContext stores rms_token + user
    R-->>U: navigate to dashboard
```

What to say about errors: invalid body → 400; unknown email or wrong password → the same 401
`INVALID_CREDENTIALS`; too many attempts → 429 from the rate limiter.

### Create-recipient flow

1. `RecipientFormPage` with React Hook Form + `recipient.schema.ts`; tags via `TagInput` + `Controller`.
2. `createRecipient()` in `api/recipients.api.ts`; the interceptor adds the Bearer token.
3. `authenticate` → `requireRole(roleReader, "admin")` → `validate({ body })` → controller.
4. `RecipientService.create` → `findByEmail` → 409 if taken → `repository.create`.
5. 201 → toast → navigate to `/recipients`. A 409 is shown on the email field with `setError`.

```mermaid
sequenceDiagram
    participant F as RecipientFormPage
    participant API as recipients.api.ts
    participant MW as authenticate / requireRole / validate
    participant C as RecipientController
    participant S as RecipientService
    participant Repo as MongoRecipientRepository
    participant DB as MongoDB
    F->>API: createRecipient(input)
    API->>MW: POST /api/recipients (Bearer token)
    MW->>C: user is admin, body valid
    C->>S: create(input)
    S->>Repo: findByEmail(email)
    Repo->>DB: findOne({ email })
    DB-->>Repo: null
    S->>Repo: create(normalized input)
    Repo->>DB: insert
    DB-->>Repo: document
    Repo-->>S: Recipient
    S-->>C: Recipient
    C-->>API: 201 { success: true, data }
    API-->>F: Recipient
    F->>F: toast + navigate to /recipients
```

### Import flow

1. `ImportPage`: choose a file, client-side type and size check, `FormData` with field `file`,
   progress with `onUploadProgress`.
2. `POST /api/imports/recipients`: `authenticate` → admin check → `upload.single("file")` (413 / 415).
3. `ImportController` detects the `FileType` and calls `ImportService.importFile`.
4. The service picks the importer from the `Record<FileType, Importer>` registry; the importer returns
   `ImportResult { valid, errors }` without throwing for bad rows.
5. Valid rows are saved with `insertMany(..., { ordered: false })` (optionally in a transaction);
   database duplicates become row errors.
6. Response `{ importedCount, failedCount, errors }` → UI shows "X imported, Y failed (row N: reason)".

```mermaid
sequenceDiagram
    participant P as ImportPage
    participant M as upload.ts (Multer)
    participant C as ImportController
    participant S as ImportService
    participant I as Importer (registry)
    participant R as Recipient module
    participant DB as MongoDB
    P->>M: POST /api/imports/recipients (FormData file)
    M->>M: size and type checks (413/415)
    M->>C: req.file.buffer
    C->>S: importFile(fileType, buffer)
    S->>I: importers[fileType].parse(buffer)
    I-->>S: { valid, errors }
    S->>R: save valid rows
    R->>DB: insertMany(rows, { ordered: false })
    DB-->>R: inserted + write errors
    R-->>S: insertedCount + row errors
    S-->>C: { importedCount, failedCount, errors }
    C-->>P: 200 summary
```

### Send-message flow

1. `SendMessagePage`: select recipients, choose channel, write the message (counter).
2. `POST /api/messages/send` → `authenticate` → admin check → `validate` (1–100 ids, message 1–1000
   chars, channel enum).
3. `ChannelService` loads recipients through the recipient module.
4. For each recipient: `ConsentChecker.isOptedIn` → if not, status `skipped`; otherwise
   `senders[channel].send()` → `sent` or `failed`.
5. A `DeliveryLog` is saved for **every** attempt.
6. Response `{ results }` → per-recipient result list in the UI; logs visible on `/deliveries` and in
   `DeliveryHistory` on the details page.

```mermaid
sequenceDiagram
    participant P as SendMessagePage
    participant C as ChannelController
    participant S as ChannelService
    participant RS as Recipient module
    participant CC as ConsentChecker
    participant MS as MessageSender
    participant D as DeliveryRepository
    P->>C: POST /api/messages/send
    C->>S: send(recipientIds, channel, message)
    S->>RS: findManyByIds(ids)
    RS-->>S: recipients
    loop each recipient
        S->>CC: isOptedIn(id, channel)
        alt opted out
            S->>D: save log (skipped)
        else opted in
            S->>MS: senders[channel].send(recipient, message)
            MS-->>S: { status: sent, messageId } or { status: failed, error }
            S->>D: save log (sent or failed)
        end
    end
    S-->>C: results[]
    C-->>P: 200 { results }
```

Point out while drawing: the loop never stops because senders never throw (LSP), the service only
depends on small interfaces (ISP), and adding WhatsApp is one new sender plus a registry entry (OCP).
