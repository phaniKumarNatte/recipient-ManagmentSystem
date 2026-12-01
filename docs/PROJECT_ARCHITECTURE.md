# Project Architecture: Recipient Management System

This document describes the **final** architecture of the Recipient Management System and explains how it grows step by step from the intentionally simple `step0` baseline to the production-ready `step7` version.

Read it:

- once at the start (Phase 1, Steps 1–6) to get the big picture,
- again after each SOLID milestone tag, to see which part of the picture you just built,
- before interviews, as a summary of "how my project is structured and why".

Related documents:

- `docs/DEVELOPMENT_ROADMAP.md` — every step in detail (the main document)
- `docs/SOLID_NOTES.md` — each SOLID principle with before/after code and `git diff` commands
- `docs/TYPESCRIPT_NOTES.md` — the TypeScript ideas used in this architecture
- `docs/TESTING_GUIDE.md` — how each layer is tested
- `docs/INTERVIEW_PREPARATION.md` — questions and spoken answers

A note on "You implement" vs "Claude explains": this document is entirely **Claude explains**. Nothing here is a task by itself. Every piece of code you write is described in a numbered step of the roadmap, and this document points to those steps.

---

## 1. The big picture

The application is a classic MERN system with TypeScript on both sides:

- **Browser / React app** (Vite dev server on port `5173`) renders pages, holds UI state, validates forms and calls the API.
- **Axios client** (`frontend/src/api/client.ts`) is the only place that knows how to talk HTTP. It adds the JWT and handles 401 responses.
- **Express API** (port `5000`) receives requests, runs middleware, validates input, applies business rules and returns a consistent JSON envelope.
- **MongoDB 7** (local, `mongodb://127.0.0.1:27017`, database `recipient_management`) stores users, recipients, consents and delivery logs. Mongoose maps documents to typed models.

```mermaid
flowchart LR
  subgraph Browser["Browser (localhost:5173)"]
    UI["React pages and components"]
    HOOKS["Custom hooks and Context<br/>(useAuth, useRecipients, ...)"]
    APIMOD["API modules<br/>(auth.api.ts, recipients.api.ts, ...)"]
    AX["Axios client (client.ts)<br/>request + response interceptors"]
    UI --> HOOKS --> APIMOD --> AX
  end

  subgraph Server["Express API (localhost:5000)"]
    MW["Global middleware<br/>helmet, cors, json, logger"]
    ROUTES["Module routers<br/>/api/auth, /api/recipients, ..."]
    LAYERS["validate -> controller -> service -> repository"]
    ERR["errorHandler"]
    MW --> ROUTES --> LAYERS
    LAYERS -. "errors" .-> ERR
  end

  DB[("MongoDB 7<br/>recipient_management")]

  AX -- "HTTP JSON + Authorization: Bearer token" --> MW
  LAYERS -- "Mongoose queries" --> DB
  DB -- "documents" --> LAYERS
  LAYERS -- "{ success, data } or { success, error }" --> AX
```

Key ideas to remember:

- The browser never talks to MongoDB. It only talks to the Express API.
- React components never call Axios directly. They call hooks, hooks call API modules, API modules use the shared Axios client (frontend DIP, Step 172).
- Express controllers never call Mongoose directly after `step1`. They call services, and services call repositories (backend SRP, Steps 157–165).
- Every response has the same envelope shape, so the frontend can unwrap it in one place (Step 119).

---

## 2. Technology choices in one place

**Frontend**

- React + Vite + TypeScript strict (Steps 9–10)
- Tailwind CSS via the Vite plugin, no UI component library (Step 12)
- React Router (Step 14), nested routes with `<Outlet />` (Step 85)
- Axios with interceptors (Steps 60, 76–77)
- Context API for auth and toasts (Steps 73, 111)
- React Hook Form + Zod for forms (Steps 28, 97)
- Vitest + React Testing Library + user-event + jest-dom (Step 15)

**Backend**

- Node.js 20 LTS, Express, TypeScript strict, CommonJS modules for Jest simplicity (Steps 34–35)
- `tsx watch` in development, `tsc` for builds (Step 35)
- Mongoose for MongoDB (Steps 43, 49, 102)
- Zod for request validation and env validation, types through `z.infer` (Steps 42, 51, 160)
- `jsonwebtoken` for JWT, `bcrypt` for password hashing (Steps 50, 53)
- Multer, `csv-parse`, `xlsx` for bulk import (Steps 175–178)
- `helmet` and `express-rate-limit` added only in Step 231
- Jest + ts-jest + Supertest + `mongodb-memory-server` (Steps 45, 55)

**Tooling**

- ESLint and Prettier on both sides (Steps 11, 36)
- Git on a single `main` branch with annotated milestone tags (Step 8 onward)
- Postman collection and environment in `postman/` (Step 46 onward)

---

## 3. Final folder structure

### 3.1 Project root

```text
recipient-ManagmentSystem/
  README.md                      # application README (written in Step 236)
  .gitignore                     # Step 8
  docs/
    HANDBOOK_BRIEF.md            # the original brief, moved here in Step 236
    DEVELOPMENT_ROADMAP.md
    PROJECT_ARCHITECTURE.md
    SOLID_NOTES.md
    TYPESCRIPT_NOTES.md
    TESTING_GUIDE.md
    PRACTICE_TASKS.md
    INTERVIEW_PREPARATION.md
    PROGRESS_TRACKER.md
  postman/
    RecipientManagement.postman_collection.json
    local.postman_environment.json
  frontend/
  backend/
```

Until Step 236 the brief stays at the root as `readme.md`. Because Windows file names are case-insensitive, Step 236 first moves it with `git mv readme.md docs/HANDBOOK_BRIEF.md` and only then creates the application `README.md`.

### 3.2 Frontend

```text
frontend/
  .env                           # VITE_API_URL=http://localhost:5000/api (never committed)
  .env.example                   # committed template
  index.html
  vite.config.ts                 # Vite + Tailwind plugin + Vitest "test" block
  tsconfig.json / tsconfig.app.json / tsconfig.node.json
  eslint.config.js
  .prettierrc
  src/
    main.tsx                     # React root, BrowserRouter, providers
    App.tsx                      # renders AppRoutes
    index.css                    # Tailwind entry
    vite-env.d.ts                # ImportMetaEnv typing (Step 59)

    routes/
      AppRoutes.tsx              # route table (Step 14, grows over time)
      ProtectedRoute.tsx         # Step 78
      PublicOnlyRoute.tsx        # Step 79
      RequireRole.tsx            # Step 212

    layouts/
      AuthLayout.tsx             # centered card for public pages (Step 16)
      AppLayout.tsx              # sidebar + header + <Outlet /> (Step 85)

    pages/
      LoginPage.tsx
      DashboardPage.tsx
      RecipientListPage.tsx
      RecipientFormPage.tsx      # create and edit mode
      RecipientDetailsPage.tsx
      ImportPage.tsx
      SendMessagePage.tsx
      DeliveryLogsPage.tsx
      NotFoundPage.tsx

    components/
      ui/
        TextInput.tsx
        PasswordInput.tsx
        Button.tsx
        FormField.tsx
        TagInput.tsx
        Table.tsx
        Pagination.tsx
        Spinner.tsx
        Alert.tsx
        EmptyState.tsx
        ConfirmDialog.tsx
        Badge.tsx
        Toast.tsx
      layout/
        Sidebar.tsx
        Header.tsx
      auth/
        LoginForm.tsx
      recipients/
        RecipientRow.tsx         # or a columns config for Table<Recipient>
        RecipientFilters.tsx
        SearchInput.tsx
        ConsentToggles.tsx
        DeliveryHistory.tsx

    context/
      AuthContext.tsx            # AuthProvider (Step 73)
      ToastContext.tsx           # Step 111

    hooks/
      useAuth.ts
      useLoginForm.ts
      useDebounce.ts
      useRecipients.ts
      useRecipient.ts
      usePermissions.ts

    api/
      client.ts                  # axios instance + interceptors
      errors.ts                  # getErrorMessage(unknown)
      auth.api.ts
      recipients.api.ts
      imports.api.ts
      messages.api.ts
      deliveries.api.ts
      consents.api.ts

    types/
      api.types.ts               # ApiResponse<T>, Paginated<T>
      auth.types.ts
      recipient.types.ts
      import.types.ts
      message.types.ts
      delivery.types.ts
      consent.types.ts

    validation/
      auth.schema.ts
      recipient.schema.ts

    mocks/
      recipients.mock.ts         # mock data used before the API exists (Step 113)

    test/
      setup.ts                   # jest-dom matchers, cleanup
```

Tests live next to the code they test, for example `components/ui/Button.test.tsx` or `hooks/useDebounce.test.ts`.

### 3.3 Backend

```text
backend/
  .env                           # never committed
  .env.example                   # Step 41
  package.json
  tsconfig.json                  # strict, rootDir src, outDir dist, CommonJS
  jest.config.ts                 # Step 45
  eslint.config.js
  .prettierrc
  scripts/
    seed.ts                      # Step 50 (users), extended in Step 229
  src/
    app.ts                       # builds and exports the Express app (no listen)
    server.ts                    # connects DB, then listens
    modules/
      auth/
        auth.routes.ts
        auth.controller.ts
        auth.service.ts          # Step 164
        auth.repository.ts       # UserRepository interface + MongoUserRepository (Steps 164, 171)
        auth.model.ts            # exports UserModel (Step 49)
        auth.validation.ts       # login schema (Step 51)
        auth.types.ts            # Role, AuthUser, ...
        index.ts
      recipient/
        recipient.routes.ts
        recipient.controller.ts
        recipient.service.ts
        recipient.repository.ts  # RecipientRepository interface + MongoRecipientRepository
        recipient.model.ts
        recipient.validation.ts
        recipient.types.ts
        index.ts
      import/
        importers/
          importer.interface.ts  # Importer, ImportResult (Step 186)
          csv.importer.ts
          excel.importer.ts
          json.importer.ts       # Step 189
        import.service.ts
        import.routes.ts
        import.controller.ts
        index.ts
      channel/
        senders/
          sender.interface.ts    # Channel, SendResult, MessageSender (Step 195)
          email.sender.ts
          sms.sender.ts
        channel.service.ts
        channel.routes.ts
        channel.controller.ts
        index.ts
      delivery/
        delivery.model.ts
        delivery.repository.ts
        delivery.service.ts
        delivery.routes.ts
        delivery.controller.ts
        index.ts
      consent/
        consent.checker.ts       # ConsentChecker (Step 221)
        consent.model.ts
        consent.repository.ts
        index.ts
    shared/
      config/
        index.ts                 # Zod-validated env (Step 42)
      db/
        connect.ts               # connectDatabase / disconnectDatabase (Step 43)
      middlewares/
        auth.ts                  # authenticate (Step 70)
        roleCheck.ts             # requireRole (Step 210)
        validate.ts              # validate({ body?, query?, params? }) (Step 160)
        errorHandler.ts          # errorHandler + notFoundHandler (Steps 44, 159)
        upload.ts                # multer (Step 175)
      utils/
        logger.ts
        ApiError.ts              # Step 158
        asyncHandler.ts          # Step 158
        jwt.ts                   # signAccessToken / verifyAccessToken (Step 53)
        password.ts              # hashPassword / comparePassword (Step 50)
        escapeRegex.ts           # Step 132
      types/
        express.d.ts             # req.user typing (Step 69)
        common.ts                # ApiResponse<T>, Paginated<T> (Step 119)
  tests/
    unit/                        # services, importers, senders (fakes, no DB)
    integration/                 # Supertest + mongodb-memory-server
    fakes/
      InMemoryRecipientRepository.ts
      InMemoryUserRepository.ts
      FakeSender.ts
      FakeConsentChecker.ts
    helpers/
      testDb.ts
      authHelper.ts
      factories.ts
    fixtures/                    # sample CSV / XLSX / JSON files
```

The backend is **feature-based** (one folder per module), not layer-based (one folder for all controllers, one for all services). Feature folders keep everything about "recipients" in one place. When you delete or change a feature, you touch one folder.

---

## 4. Frontend architecture

### 4.1 The layers of the frontend

Think of the frontend as layers too, just like the backend. Each layer only talks to the one below it.

```text
pages            -> compose a screen from components and hooks
components       -> render UI from props; raise events
hooks / context  -> hold state and logic; call API modules
api modules      -> one function per endpoint; unwrap the envelope
api/client.ts    -> axios instance, base URL, interceptors
```

This gives you three practical rules:

- A **component** never imports `axios` or `api/client.ts` (Step 172).
- A **page** is mostly composition: it calls hooks, passes data to components and handles navigation.
- A **hook** is where loading, error and data state live, so you can test it by mocking one API module.

### 4.2 Pages

Pages map one-to-one to routes. They are the "screens" from the text wireframes in Step 3.

- `LoginPage` — composes `AuthLayout` + `LoginForm` + `useLoginForm` (after the SRP refactor in Step 32).
- `DashboardPage` — placeholder cards linking to features (Step 88).
- `RecipientListPage` — table, search, filters, pagination; reads and writes URL state (Steps 113–142).
- `RecipientFormPage` — create (`/recipients/new`, Step 94) and edit (`/recipients/:id/edit`, Step 148) modes in one component.
- `RecipientDetailsPage` — details, consent toggles, delivery history (Steps 144, 207, 218).
- `ImportPage` — file upload and row-level results (Steps 181–183).
- `SendMessagePage` — recipient selection, channel, message, per-recipient results (Steps 200–201).
- `DeliveryLogsPage` — paginated, filtered delivery logs (Step 206).
- `NotFoundPage` — `*` fallback (Step 90).

### 4.3 Layouts

- `AuthLayout` (Step 16) — a centered card for public pages. Only `/login` uses it.
- `AppLayout` (Step 85) — sidebar, header and a content area with `<Outlet />`. Every protected page renders inside it. Making it responsive with a mobile menu toggle is Step 89.

Layouts are a good place to show nested routing: the router decides **which** page to show, the layout decides **where** it appears.

### 4.4 Reusable UI components (`components/ui`)

These components know nothing about recipients, users or the API. They receive everything through props.

- `TextInput` (Step 19) and `PasswordInput` (Step 21) — label, id/htmlFor, error slot, forward native input props.
- `Button` (Step 22) — variants plus all native `ButtonHTMLAttributes` (frontend LSP example).
- `FormField` (Step 100) — wraps any input with label, error and hint (frontend OCP example).
- `TagInput` (Step 96) — chips, add on Enter/comma, dedupe, max 10.
- `Table<T>` (Step 114) — generic table driven by a `columns` config (frontend OCP example).
- `Pagination` (Step 126), `Spinner`, `Alert`, `EmptyState` (Step 116), `Badge` (Step 115), `ConfirmDialog` (Step 153), `Toast` (Step 111).

Feature components live in feature folders (`components/auth`, `components/recipients`, `components/layout`). They may know about domain types such as `Recipient`, but they still do not call the API directly.

### 4.5 Hooks

- `useAuth` (Step 74) — reads `AuthContext`, throws if used outside `AuthProvider`.
- `useLoginForm` (Step 32) — the logic half of the login form.
- `useDebounce` (Step 134) — returns a value that updates only after a delay.
- `useRecipients` (Step 120) — fetches the paginated list for the current URL query; handles loading, error, cancellation (Step 136).
- `useRecipient` (Step 144) — fetches one recipient by id.
- `usePermissions` (Step 212) — exposes only `can(action)`, hiding the full user object (frontend ISP example).

### 4.6 Context

Context is used for **app-wide state that many distant components need**:

- `AuthContext` (Step 73) — `user`, `token`, `status: 'loading' | 'authenticated' | 'anonymous'`, plus `login` and `logout` functions.
- `ToastContext` (Step 111) — a function to show a success or error toast from anywhere.

Context is **not** used for recipient lists, filters or forms. Those are either local or URL state (see 4.10).

### 4.7 The API layer

- `api/client.ts` (Step 60) — one Axios instance with `baseURL = import.meta.env.VITE_API_URL`, a timeout and JSON headers.
  - Request interceptor (Step 76) attaches `Authorization: Bearer <token>`.
  - Response interceptor (Step 77) handles 401: clears the token and redirects to `/login`, without looping when the 401 comes from the login call itself.
- One file per backend module: `auth.api.ts`, `recipients.api.ts`, `imports.api.ts`, `messages.api.ts`, `deliveries.api.ts`, `consents.api.ts`. Each function returns **unwrapped, typed data**, not the Axios response.
- `api/errors.ts` (Step 64) — `getErrorMessage(error: unknown): string` turns any thrown value into a friendly message using `axios.isAxiosError` narrowing.

### 4.8 Routes

- `AppRoutes.tsx` (Step 14) defines all routes.
- `ProtectedRoute` (Step 78) — if `status === 'anonymous'`, redirect to `/login` with `state.from`; if `'loading'`, show a spinner.
- `PublicOnlyRoute` (Step 79) — keeps logged-in users away from `/login`.
- `RequireRole` (Step 212) — protects admin-only pages such as `/import`, `/messages/send` and `/recipients/new`.

Final route map:

- `/login` — public-only, `AuthLayout`
- `/` — Dashboard
- `/recipients` — list
- `/recipients/new` — create (admin)
- `/recipients/:id` — details
- `/recipients/:id/edit` — edit (admin)
- `/import` — bulk import (admin)
- `/messages/send` — send message (admin)
- `/deliveries` — delivery logs
- `*` — NotFound

### 4.9 Validation and types

- `validation/auth.schema.ts` (Step 28) and `validation/recipient.schema.ts` (Step 97) hold Zod schemas used by React Hook Form through `zodResolver`. Form value types come from `z.infer`.
- `types/*.types.ts` hold DTOs that match the backend responses. The brief says shared types live in `frontend/src/types`, with **no type-sharing tooling** between frontend and backend. So when a backend response shape changes, you update the matching frontend type by hand. This is a deliberate simplicity trade-off.

Client validation is for **user experience** (fast feedback). Server validation is for **correctness and security**. Both exist, and the server is always the final authority (Step 110 shows server errors on the form).

### 4.10 State management choices

There is no Redux or other state library. Each piece of state lives in the simplest place that works.

**Local component state (`useState`)**

- Form field values before React Hook Form (Step 20), show/hide password (Step 21), the mobile menu toggle (Step 89), the selected file on the import page (Step 181), the selected recipient checkboxes on the send page (Step 200).
- Rule: if only one component (and its children) needs it, keep it local.

**Context**

- Auth (`AuthContext`) and toasts (`ToastContext`).
- Rule: use Context when many unrelated components need the same value and passing props would go through many layers. Context re-renders all consumers on change, so do not put fast-changing values in it.

**URL state (`useSearchParams`)**

- `page` (Step 127), `search` (Step 135), `tag`, `createdFrom`, `createdTo` (Step 141) on the recipient list; filters and page on the delivery logs page.
- Rule: if the user would expect "refresh", "back" or "share this link" to keep it, it belongs in the URL. Step 141 makes the URL the **single source of truth** for search, filters and pagination.

**Server state inside hooks**

- Data fetched from the API (`useRecipients`, `useRecipient`) lives in hook state with `loading`, `error` and `data`. It is derived from the URL and refetched when the URL changes. A library like TanStack Query could replace this later, but writing it by hand first teaches you effects, cleanup and race conditions (Step 136).

**Form state (React Hook Form)**

- Values, errors, touched and submitting state for the login and recipient forms (Steps 28, 97).

### 4.11 Example frontend data flow: searching recipients

```text
User types "ali" in SearchInput
  -> local input state updates on each keystroke
  -> useDebounce waits 300 ms (Step 134)
  -> setSearchParams({ search: "ali", page: "1" }) (Step 135)
  -> useRecipients sees new URL params
  -> aborts the previous request with AbortController (Step 136)
  -> recipients.api.listRecipients({ page: 1, limit: 10, search: "ali" })
  -> client.ts adds the Bearer token
  -> GET /api/recipients?page=1&limit=10&search=ali
  -> response envelope unwrapped to Paginated<Recipient>
  -> Table<Recipient> and Pagination re-render
```

---

## 5. Backend architecture

### 5.1 `app.ts` vs `server.ts`

Step 38 splits the entry point in two:

- `app.ts` creates the Express app, registers middleware and routers, and **exports** it. It never calls `listen()`.
- `server.ts` validates config, connects to MongoDB (Step 43), and only then calls `app.listen(PORT)`.

Why: Supertest can import `app` and send requests to it **without** opening a real port and without connecting to the dev database. This is the single most important testability decision in the backend.

### 5.2 Middleware order in `app.ts`

Order matters because Express runs middleware top to bottom (Step 33).

```text
1. helmet()                            (Step 231)
2. cors({ origin: CORS_ORIGIN })       (Step 39)
3. express.json({ limit: "100kb" })    (Step 39; limits reviewed in Step 231)
4. request logger                      (Step 39)
5. /api/health                         (Step 40)
6. /api/auth        -> authRouter      (login is rate limited in Step 231)
7. /api/recipients  -> recipientRouter (+ consent routes under /:id/consents)
8. /api/imports     -> importRouter
9. /api/messages    -> channelRouter
10. /api/deliveries -> deliveryRouter
11. notFoundHandler                    (Step 44)
12. errorHandler                       (Step 44, upgraded in Step 159)
```

The error handler must be **last** and must have four parameters `(err, req, res, next)` so Express recognizes it as an error handler.

### 5.3 The request lifecycle

This is the lifecycle from brief Section 10, shown for `POST /api/recipients` after `step2`:

```mermaid
sequenceDiagram
  autonumber
  participant C as Client (React + Axios)
  participant MW as Global middleware
  participant R as recipient.routes.ts
  participant A as authenticate / requireRole
  participant V as validate(createRecipientSchema)
  participant CT as RecipientController
  participant S as RecipientService
  participant RP as MongoRecipientRepository
  participant M as RecipientModel (Mongoose)
  participant DB as MongoDB
  participant EH as errorHandler

  C->>MW: POST /api/recipients + Bearer token + JSON body
  MW->>R: cors, json parser, logger passed
  R->>A: verify JWT, check role admin
  A->>V: req.user set
  V->>CT: req.body parsed and replaced with typed data
  CT->>S: create(input)
  S->>RP: findByEmail(email)
  RP->>M: findOne({ email })
  M->>DB: query
  DB-->>M: null
  M-->>RP: null
  RP-->>S: null (no duplicate)
  S->>RP: create(input)
  RP->>M: RecipientModel.create(...)
  M->>DB: insertOne
  DB-->>M: document
  M-->>RP: document
  RP-->>S: Recipient (plain object)
  S-->>CT: Recipient
  CT-->>C: 201 { success: true, data: recipient }
  Note over S,EH: If any layer throws (ApiError, ZodError, E11000, CastError),<br/>asyncHandler forwards it to errorHandler, which sends<br/>{ success: false, error: { code, message, details? } }
```

### 5.4 The responsibility of each layer and when it pays off

**Global middleware** (Steps 39, 231)

- Responsibility: cross-cutting concerns for every request — security headers, CORS, body parsing, logging.
- Pays off: you write it once and never repeat it in routes.

**Routes** (`*.routes.ts`, Step 103)

- Responsibility: map an HTTP method + path to a chain of middleware and one controller method. Nothing else.
- Pays off: you can read one file and see every endpoint of a module, plus which ones need `authenticate`, `requireRole('admin')` and `validate(...)`.

**Auth and role middleware** (`authenticate` Step 70, `requireRole` Step 210)

- Responsibility: "who are you?" (401) and "are you allowed?" (403).
- Pays off: protection is declared on the route, not hidden inside controllers, so it is hard to forget.

**Validation middleware** (`validate({ body?, query?, params? })`, Step 160)

- Responsibility: parse input with a Zod schema; on failure, produce a 400 `VALIDATION_ERROR` with details; on success, replace `req.body` / `req.query` / `req.params` with the parsed, typed values.
- Pays off: controllers and services can trust their input. Before Step 160, every controller method repeated `safeParse` and the error response.

**Controller** (`*.controller.ts`)

- Responsibility: translate HTTP to a function call and back. Read `req`, call one service method, send the status code and envelope.
- Pays off: a thin controller is easy to read and almost never has bugs. HTTP details (status codes, headers) stay out of the service.

**Service** (`*.service.ts`, Step 162)

- Responsibility: business rules. Examples: "email must be unique", "soft delete sets `isDeleted` and `deletedAt`", "skip a send when consent is off", "build pagination metadata".
- Pays off: rules live in one place and can be unit tested with fakes (Step 170), without HTTP or a database.

**Repository** (`*.repository.ts`, Steps 161, 167)

- Responsibility: data access. It hides Mongoose: queries, `lean()`, projections, converting `_id` to `id`.
- Pays off: the service depends on an interface (`RecipientRepository`), so tests can pass an `InMemoryRecipientRepository`. Query optimizations (Step 232) happen in one file.

**Mongoose model** (`*.model.ts`)

- Responsibility: schema, field rules, indexes, `toJSON` transforms.
- Pays off: database-level guarantees (unique index) that hold even when two requests race (Step 105).

**Error handler** (`errorHandler.ts`, Steps 44, 159)

- Responsibility: turn any error into the error envelope with the right status code; never leak stack traces in production.
- Pays off: services can simply `throw new ApiError(404, "NOT_FOUND", "Recipient not found")` and stop thinking about responses.

**When layers do NOT pay off.** For a tiny endpoint like `GET /api/health`, a route with an inline handler is enough. The layers exist because the recipient module has many rules and needs tests. This is why the roadmap first builds the fat controller (`step0`) and only then splits it: you feel the pain before you get the cure.

### 5.5 Error handling design

- Step 44: `notFoundHandler` returns 404 `NOT_FOUND` for unknown routes; `errorHandler` returns a generic 500 `INTERNAL_ERROR`.
- Step 158: `ApiError` (status code, error code, message, optional details) and `asyncHandler` (forwards rejected promises to `next`).
- Step 159: `errorHandler` maps:
  - `ApiError` → its own status and code
  - `ZodError` → 400 `VALIDATION_ERROR` with field details
  - MongoDB duplicate key (code 11000) → 409 `DUPLICATE_EMAIL`
  - Mongoose `CastError` → 400 `VALIDATION_ERROR`
  - Multer limit errors → 413 `FILE_TOO_LARGE` (Step 175)
  - anything else → 500 `INTERNAL_ERROR`, with the stack only logged, never sent in production (Steps 231, 234)

---

## 6. Module boundaries

### 6.1 The rules

From brief Section 4:

1. Each module exposes **only** what other modules need, through its `index.ts`.
2. A module **never** imports another module's Mongoose model.
3. Modules may import from `shared/` freely. `shared/` never imports from `modules/`.
4. `app.ts` imports only routers from module `index.ts` files.

Think of `index.ts` as the module's **public API**. Everything else in the folder is private.

What the recipient module's `index.ts` exports after `step2`:

- `recipientRouter` — mounted by `app.ts` under `/api/recipients`
- `recipientService` — used by other modules (import, channel, consent)
- `type Recipient`, `type RecipientInput` — types other modules may need

Everything else (`RecipientModel`, `MongoRecipientRepository`, the controller, the Zod schemas) stays private. The wiring code that creates these exports lives directly in `index.ts`, as shown in Section 9.

### 6.2 Which module uses which

```mermaid
flowchart TD
  APP["app.ts"] --> AUTH["auth"]
  APP --> REC["recipient"]
  APP --> IMP["import"]
  APP --> CH["channel"]
  APP --> DEL["delivery"]
  APP --> CON["consent"]

  IMP -- "save valid rows via recipientService" --> REC
  CH -- "load recipients by id" --> REC
  CH -- "write a log per attempt" --> DEL
  CH -- "ConsentChecker (step6b)" --> CON
  CON -- "check recipient exists" --> REC
  SHARED["shared/ (config, db, middlewares, utils, types)"]
  AUTH --> SHARED
  REC --> SHARED
  IMP --> SHARED
  CH --> SHARED
  DEL --> SHARED
  CON --> SHARED
```

Arrows always point from the module that **uses** to the module that is **used**. There are no cycles. If you ever feel you need a cycle, it usually means a rule belongs in a different module.

`requireRole` in `shared/middlewares/roleCheck.ts` receives a `RoleReader` at Step 221. The middleware only knows the small interface; the auth module provides the implementation through its `index.ts`, and `app.ts` (or the route files) pass it in.

### 6.3 Example: the channel module uses the recipient module

At Step 199, `POST /api/messages/send` needs the recipients behind the ids in the request. The channel module must not do this:

```ts
// BAD — channel.service.ts reaching into another module's model
import { RecipientModel } from "../recipient/recipient.model";

const recipients = await RecipientModel.find({ _id: { $in: ids }, isDeleted: false });
```

Problems: the channel module now knows recipient storage details (the `isDeleted` rule, the Mongoose model), it cannot be unit tested without MongoDB, and a change to the recipient schema can silently break channel code.

Instead, the channel service declares what it needs, and the channel `index.ts` passes in something from the recipient module's public API:

```ts
// backend/src/modules/channel/channel.service.ts (illustrative)
import type { Recipient } from "../recipient";
import type { Channel, MessageSender, SendResult } from "./senders/sender.interface";

export interface RecipientLookup {
  findManyByIds(ids: string[]): Promise<Recipient[]>;
}

export class ChannelService {
  constructor(
    private readonly senders: Record<Channel, MessageSender>,
    private readonly recipients: RecipientLookup,
  ) {}

  async send(ids: string[], channel: Channel, message: string): Promise<SendResult[]> {
    const found = await this.recipients.findManyByIds(ids);
    const sender = this.senders[channel];
    return Promise.all(found.map((recipient) => sender.send(recipient, message)));
  }
}
```

```ts
// backend/src/modules/channel/index.ts (illustrative)
import { recipientService } from "../recipient";
import { ChannelService } from "./channel.service";
import { EmailSender } from "./senders/email.sender";
import { SmsSender } from "./senders/sms.sender";

const channelService = new ChannelService(
  { email: new EmailSender(), sms: new SmsSender() },
  recipientService, // structurally satisfies RecipientLookup
);
```

`RecipientLookup` is an illustrative name for "the small slice of the recipient module that channel needs". The interesting part comes later: in Step 219 (`step6a`) the channel service is given a **fat** `IRecipientService` dependency to check consent, and in Step 221 (`step6b`) it is replaced by the narrow `ConsentChecker` from the consent module. See `SOLID_NOTES.md` (ISP).

---

## 7. API communication

### 7.1 The response envelope

Defined in `backend/src/shared/types/common.ts` (Step 119) and mirrored in `frontend/src/types/api.types.ts`:

```ts
export interface ApiSuccess<T> { success: true; data: T }
export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
```

Why an envelope:

- The frontend can always check `success` first. TypeScript narrows `data` vs `error` from that flag (a discriminated union).
- Error responses always have a machine-readable `code` (for logic, like `DUPLICATE_EMAIL` → highlight the email field in Step 110) and a human `message` (for display).
- `details` carries field-level validation errors, typed as `unknown` because its shape depends on the error.

### 7.2 Status codes used

- `200` — successful read, update, delete, login, import, send
- `201` — recipient created
- `400` `VALIDATION_ERROR` — bad body, query or params (including an invalid ObjectId)
- `401` `UNAUTHORIZED` — missing, invalid or expired token
- `401` `INVALID_CREDENTIALS` — wrong email or password (same message for both, Step 54)
- `403` `FORBIDDEN` — logged in, but the role is not allowed (Step 211)
- `404` `NOT_FOUND` — unknown route, missing or soft-deleted recipient
- `409` `DUPLICATE_EMAIL` — email already used (including by a soft-deleted recipient)
- `413` `FILE_TOO_LARGE` — upload above `MAX_UPLOAD_MB`
- `415` `UNSUPPORTED_FILE_TYPE` — upload that is not CSV, XLSX or JSON
- `500` `INTERNAL_ERROR` — anything unexpected; never includes a stack trace in production

### 7.3 Endpoint list

Health and auth:

- `GET /api/health` — public. Status, uptime, timestamp (Step 40); DB state added in Step 43.
- `POST /api/auth/login` — public. Body `{ email, password }` → `{ token, user: { id, name, email, role } }` (Steps 52–53). Rate limited in Step 231.
- `GET /api/auth/me` — authenticated → `{ user }` (Step 71).

Recipients:

- `GET /api/recipients?page=&limit=&search=&tag=&createdFrom=&createdTo=` — authenticated → `Paginated<Recipient>` (Steps 118, 124–125, 132, 139).
- `GET /api/recipients/tags` — authenticated → `string[]` (Step 140). Registered **before** `/:id` so "tags" is not treated as an id.
- `GET /api/recipients/:id` — authenticated (Step 143).
- `POST /api/recipients` — authenticated; admin-only from Step 211 (Step 104).
- `PATCH /api/recipients/:id` — authenticated; admin-only from Step 211 (Step 147).
- `DELETE /api/recipients/:id` — soft delete; authenticated; admin-only from Step 211 (Step 152).

Import, messaging and deliveries:

- `POST /api/imports/recipients` — admin; multipart field `file` → `{ importedCount, failedCount, errors: { row, message }[] }` (Steps 176–180).
- `POST /api/messages/send` — admin; body `{ recipientIds, channel, message }` → `{ results: { recipientId, status, messageId?, error? }[] }` (Step 199).
- `GET /api/deliveries?page=&limit=&channel=&status=&recipientId=` — authenticated → `Paginated<DeliveryLog>` (Step 205).

Consent:

- `GET /api/recipients/:id/consents` — authenticated → `{ email: boolean, sms: boolean }` (Step 217).
- `PUT /api/recipients/:id/consents/:channel` — admin; body `{ optedIn: boolean }` (Step 217).

There is **no logout endpoint**. JWT access tokens are stateless; logout removes the token on the client and clears the context (Step 80).

### 7.4 The Authorization header

Every protected request carries:

```text
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

- The token is signed with `JWT_SECRET` and contains `{ sub: userId, role }` plus `iat` and `exp` (Step 53).
- `authenticate` (Step 70) checks the `Bearer ` prefix, verifies the signature and expiry, and sets `req.user = { id, role }`.
- The frontend stores the token in `localStorage` under `rms_token` (Step 65). Step 231 discusses the trade-off against httpOnly cookies (XSS exposure vs CSRF handling).

### 7.5 Interceptors

```ts
// frontend/src/api/client.ts (shape, Steps 60, 76, 77)
import axios from "axios";

export const TOKEN_KEY = "rms_token";

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10_000,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const isLoginCall =
      axios.isAxiosError(error) && error.config?.url?.includes("/auth/login");
    if (axios.isAxiosError(error) && error.response?.status === 401 && !isLoginCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);
```

Notes:

- The login call is excluded so that "wrong password" shows an error message instead of reloading the page.
- A 403 is **not** treated like a 401. The user stays logged in and sees "You do not have permission" (Step 213).
- In Step 83 the redirect logic can be routed through the auth context so components depend on `useAuth()` rather than on storage details.

### 7.6 CORS

The browser blocks cross-origin calls unless the server allows them (Step 58). The API allows exactly `CORS_ORIGIN` (`http://localhost:5173` in development). Step 231 makes sure there is no wildcard origin in production.

---

## 8. Database design

### 8.1 Collections and fields

**User** (`backend/src/modules/auth/auth.model.ts`, `UserModel`, Step 49)

- `name` — string, required
- `email` — string, required, unique, lowercase, trimmed
- `passwordHash` — string, required, never returned (`select: false` and/or a `toJSON` transform)
- `role` — `"admin" | "viewer"`
- `createdAt`, `updatedAt` — timestamps
- Indexes: unique `{ email: 1 }`
- Created by the seed script (Step 50), not by public registration.

**Recipient** (`recipient.model.ts`, Step 102)

- `name` — 2–100 characters
- `email` — unique, lowercase, trimmed
- `phone` — optional, must match `^\+?[1-9]\d{7,14}$`
- `tags` — `string[]`, max 10, each 1–30 characters, lowercased and trimmed
- `isDeleted` — boolean, default `false`
- `deletedAt` — date, optional
- `createdAt`, `updatedAt` — timestamps
- Indexes: unique `{ email: 1 }` (Step 102); compound `{ isDeleted: 1, createdAt: -1 }` and `{ tags: 1 }` (Step 232)

**Consent** (`consent.model.ts`, Step 216)

- `recipientId` — ObjectId, ref Recipient
- `channel` — `"email" | "sms"`
- `optedIn` — boolean
- `updatedAt` — timestamp
- Indexes: compound unique `{ recipientId: 1, channel: 1 }` — at most one record per recipient per channel

**DeliveryLog** (`delivery.model.ts`, Step 203)

- `recipientId` — ObjectId, ref Recipient
- `channel` — `"email" | "sms"`
- `message` — string
- `status` — `"sent" | "failed" | "skipped"` (`skipped` added in Step 219)
- `messageId` — optional, set when sent
- `error` — optional, set when failed or skipped
- `createdAt` — timestamp
- Indexes: supports the list filters, for example `{ recipientId: 1, createdAt: -1 }` and `{ createdAt: -1 }` (reviewed in Step 232)

### 8.2 Relationships

```mermaid
erDiagram
  USER {
    ObjectId _id
    string name
    string email
    string passwordHash
    string role
    date createdAt
    date updatedAt
  }
  RECIPIENT {
    ObjectId _id
    string name
    string email
    string phone
    array tags
    boolean isDeleted
    date deletedAt
    date createdAt
    date updatedAt
  }
  CONSENT {
    ObjectId _id
    ObjectId recipientId
    string channel
    boolean optedIn
    date updatedAt
  }
  DELIVERY_LOG {
    ObjectId _id
    ObjectId recipientId
    string channel
    string message
    string status
    string messageId
    string error
    date createdAt
  }
  RECIPIENT ||--o{ CONSENT : "has 0 to 2"
  RECIPIENT ||--o{ DELIVERY_LOG : "receives"
```

- One recipient has **zero, one or two** consent records (one per channel).
- One recipient has **many** delivery logs.
- `User` is not linked to recipients. The scope does not include "who created this recipient". Adding a `createdBy` field is a reasonable practice idea, but it is not part of this project.
- References are stored as ObjectIds. The app does not use `populate()` for lists; the delivery logs page shows the recipient id, and the details page already knows the recipient.

Why separate collections instead of embedding consents and logs in the recipient document:

- Delivery logs grow without limit. Embedding them would make recipient documents huge (MongoDB has a 16 MB document limit) and slow every recipient read.
- Consents are read and written independently from the recipient profile, and they are small. A separate collection keeps the opt-out model simple: "no document" means "opted in".

### 8.3 Soft delete

- `DELETE /api/recipients/:id` sets `isDeleted: true` and `deletedAt: new Date()` (Step 152).
- Every read query filters `isDeleted: false`. After `step1`, this rule lives in **one** place: the repository.
- A second delete of the same recipient returns 404, because a soft-deleted recipient is treated as "not found".
- **Rule about uniqueness:** a soft-deleted recipient still owns its email. Creating a new recipient with that email returns 409 `DUPLICATE_EMAIL`. This is documented on purpose; supporting "re-create after delete" (for example with a partial unique index on `isDeleted: false`) is left as an exercise.
- Delivery logs of a soft-deleted recipient are kept. That is one reason to soft delete: history stays meaningful.

### 8.4 Consent: the opt-out model

- No consent record for a recipient and channel → the recipient is **opted in**.
- A record with `optedIn: false` → unsubscribed from that channel only.
- `GET /api/recipients/:id/consents` always returns both channels, filling in `true` where no record exists.
- `PUT /api/recipients/:id/consents/:channel` upserts the record (one per recipient per channel thanks to the compound unique index).
- Before sending, the channel service asks `ConsentChecker.isOptedIn(recipientId, channel)`. If the answer is `false`, it writes a `skipped` delivery log instead of calling the sender (Step 219).

### 8.5 Transactions (optional, Step 230)

Bulk import can be wrapped in a transaction so that "save rows" is all-or-nothing. MongoDB transactions require a replica set (`mongod --replSet rs0` and then `rs.initiate()` once). The code checks whether transactions are available and falls back to the normal `insertMany({ ordered: false })` path when they are not. Both paths are documented in Step 230.

---

## 9. Dependency injection

### 9.1 What we do

The project uses **manual constructor injection** with **no DI library** (brief Section 4). Each class receives its dependencies as constructor parameters typed with interfaces. Each module's `index.ts` is the **composition root**: the only place where concrete classes are created and connected.

```ts
// backend/src/modules/recipient/index.ts (after step2, illustrative)
import { Router } from "express";
import { MongoRecipientRepository } from "./recipient.repository";
import { RecipientService } from "./recipient.service";
import { RecipientController } from "./recipient.controller";
import { buildRecipientRoutes } from "./recipient.routes";

const recipientRepository = new MongoRecipientRepository();
export const recipientService = new RecipientService(recipientRepository);
const recipientController = new RecipientController(recipientService);

export const recipientRouter: Router = buildRecipientRoutes(recipientController);
export type { Recipient, RecipientInput } from "./recipient.types";
```

```ts
// backend/src/modules/recipient/recipient.service.ts (constructor only)
import type { RecipientRepository } from "./recipient.repository";

export class RecipientService {
  constructor(private readonly repository: RecipientRepository) {}
  // create, list, getById, update, softDelete ...
}
```

The service imports a **type** (`RecipientRepository`), not Mongoose. That one line is the Dependency Inversion Principle in this project (Steps 167–168).

### 9.2 How fakes are swapped in tests

Because the service only knows the interface, a test can hand it any object with the right methods:

```ts
// backend/tests/unit/recipient/recipient.service.test.ts (excerpt)
import { RecipientService } from "../../../src/modules/recipient/recipient.service";
import { InMemoryRecipientRepository } from "../../fakes/InMemoryRecipientRepository";

describe("RecipientService.create", () => {
  it("should throw DUPLICATE_EMAIL when the email already exists", async () => {
    const repository = new InMemoryRecipientRepository();
    const service = new RecipientService(repository);
    await service.create({ name: "Ana", email: "ana@example.com", tags: [] });

    await expect(
      service.create({ name: "Ana 2", email: "ana@example.com", tags: [] }),
    ).rejects.toMatchObject({ statusCode: 409, code: "DUPLICATE_EMAIL" });
  });
});
```

No MongoDB, no HTTP, no mocking library — the test runs in milliseconds. The same idea is used for:

- `AuthService` + `InMemoryUserRepository` (Step 171)
- `ChannelService` + `FakeSender` (Step 202)
- `ChannelService` + `FakeConsentChecker` (Step 221)

Integration tests (Supertest) do the opposite: they use the **real** wiring from `index.ts` against `mongodb-memory-server`, to prove the pieces fit together.

### 9.3 Frontend "injection"

The frontend does not use constructor injection. Its equivalent is:

- components depend on **hooks** (`useAuth`, `usePermissions`) instead of concrete storage or HTTP (Step 83);
- hooks depend on **API modules**, which tests replace with `vi.mock('../api/recipients.api')` (Step 172);
- Context providers are the "composition root" for app-wide services (`AuthProvider`, `ToastProvider` in `main.tsx`).

---

## 10. SOLID decisions (summary)

Full before/after code is in `docs/SOLID_NOTES.md`. This is the map.

### Backend

- **SRP — Steps 157–165, tag `step1`.** The fat recipient controller (`step0`, Step 156) is split into `recipient.validation.ts` + `validate` middleware, a thin controller, `RecipientService` and a concrete repository class. `ApiError`, `asyncHandler` and the upgraded `errorHandler` are added (Steps 158–159). Auth gets the same treatment in Step 164.
  Diff: `git diff step0 step1`.
- **DIP — Steps 166–171, 173, tag `step2`.** `RecipientRepository` becomes an interface implemented by `MongoRecipientRepository`; the service receives it through the constructor; `InMemoryRecipientRepository` makes unit tests possible (Step 170). Auth follows in Step 171 with `UserRepository` / `MongoUserRepository` / `InMemoryUserRepository`.
  Diff: `git diff step1 step2`.
- **OCP — Steps 185–189 (tags `step3a` → `step3b`) and Steps 195–198.** The `switch` on file type in `import.service.ts` (Step 184) is replaced with an `Importer` interface and a `Record<FileType, Importer>` registry; `JsonImporter` is added without editing the service (Step 189). Senders follow the same pattern with a sender registry (Step 198).
  Diff: `git diff step3a step3b`.
- **LSP — Steps 190–193 (tags `step4a` → `step4b`) and Steps 196–197.** A bad `ExcelImporter` that throws on bad rows and returns a different shape (hidden behind a cast) breaks the service at runtime (Step 191). The contract is written down and checked with a shared contract test suite (Step 192). Senders never throw for a bad address; they return `{ status: "failed", error }`.
  Diff: `git diff step4a step4b`.
- **OCP + LSP together — tag `step5` (Step 208).** Pluggable channels plus delivery logs.
  Diff: `git diff step2 step5 -- backend/src/modules/channel`.
- **ISP — Steps 219–221 (tags `step6a` → `step6b`).** The channel service first depends on a fat `IRecipientService` just to check consent (Step 219). It is split into `ConsentChecker` (consent module) and `RoleReader` (used by `requireRole`, which now reads the role fresh from the database). The fakes in tests shrink from many methods to one.
  Diff: `git diff step6a step6b`.

### Frontend

- **LSP — Step 22.** `Button` forwards all native `ButtonHTMLAttributes`, so it works anywhere a `<button>` works.
- **SRP — Step 32.** The fat `LoginPage` is split into `useLoginForm` (logic), `LoginForm` (presentation) and `LoginPage` (composition).
- **DIP — Step 83.** Components depend on `useAuth()` instead of `localStorage` and Axios.
- **OCP — Step 100.** `FormField` wraps any input; new field types do not edit existing ones.
- **OCP — Step 114.** `Table<T>` is driven by a `columns` config; adding a column never edits `Table`.
- **DIP review — Step 172.** No component imports Axios; HTTP lives in `api/*.api.ts`; hooks are tested by mocking the API module.
- **ISP — Step 212.** Components take narrow props such as `canEdit: boolean`, and `usePermissions()` exposes only `can(action)`.

---

## 11. Security and configuration overview

### 11.1 Environment configuration

Backend variables, validated with Zod in `backend/src/shared/config/index.ts` (Step 42):

- `NODE_ENV` — `development | test | production`
- `PORT` — default `5000`
- `MONGO_URI` — e.g. `mongodb://127.0.0.1:27017/recipient_management`
- `JWT_SECRET` — at least 32 characters
- `JWT_EXPIRES_IN` — e.g. `1h`
- `CORS_ORIGIN` — e.g. `http://localhost:5173`
- `MAX_UPLOAD_MB` — default `2` (added in Step 175)

The app **fails fast**: if a variable is missing or invalid, `server.ts` prints a clear message and exits before connecting to the database. The rest of the code imports a typed `config` object and never reads `process.env` directly.

Frontend variable: `VITE_API_URL=http://localhost:5000/api` in `frontend/.env`, typed through `ImportMetaEnv` in `vite-env.d.ts` (Step 59). Remember that anything prefixed `VITE_` is bundled into public JavaScript — never put secrets there.

`.env` files are git-ignored; `.env.example` files are committed (Steps 8, 41).

### 11.2 Authentication

- Passwords are hashed with bcrypt (Step 50). Only `passwordHash` is stored and it is never returned.
- Login returns the same 401 `INVALID_CREDENTIALS` message for unknown email and wrong password, so attackers cannot discover which emails exist (Step 54).
- JWTs are signed with `JWT_SECRET`, expire after `JWT_EXPIRES_IN`, and carry `{ sub, role }` (Step 53).
- `authenticate` rejects missing, malformed, badly signed and expired tokens with 401 (Steps 70, 72).

### 11.3 Authorization

- Two roles: `admin` (full access) and `viewer` (read-only).
- `requireRole('admin')` (Step 210) protects all write routes from Step 211: create, update, delete recipient, import, send, update consent.
- 401 means "who are you?"; 403 means "I know you, but no" (Step 209).
- From Step 221, `requireRole` uses a `RoleReader` to read the role fresh from the database, so a demoted user loses admin rights immediately instead of when the token expires.
- The UI hides admin-only buttons and routes (`usePermissions`, `RequireRole`, Step 212), but this is only for user experience. **The server is the real guard.**

### 11.4 Hardening in Step 231

- `helmet` — sets secure HTTP headers (for example `X-Content-Type-Options`, removing `X-Powered-By`). One line of code for a large set of sensible defaults.
- `express-rate-limit` — limits login attempts per IP to slow down password guessing.
- Strict CORS — only the configured origin.
- Body and upload limits — `express.json({ limit })` and Multer `MAX_UPLOAD_MB`.
- No stack traces in production responses (`errorHandler` checks `NODE_ENV`).
- Regex input is escaped with `escapeRegex` (Step 132) to avoid regex injection and ReDoS.
- Token storage trade-offs: `localStorage` is simple but readable by injected scripts (XSS); httpOnly cookies hide the token from JavaScript but need CSRF protection. The project keeps `localStorage` for learning and documents the alternative.

These two packages are the only new production dependencies in Phase 30, and Step 231 explains why each is worth adding.

---

## 12. How the architecture evolves

The architecture is not built in its final form. It grows in a way that lets you **see each problem before its solution**. Use `git log --oneline --decorate` to see the tags on your history.

### Before `step0` (Steps 1–155)

- Frontend grows from a static login page (Step 18) to a full recipient UI with search, filters, pagination, details, edit and delete.
- Backend gets its foundation (Steps 33–47): `app.ts`/`server.ts`, env validation, DB connection, a basic error handler.
- Auth is built **simply** (Phase 6): a Zod schema in `auth.validation.ts` and a login handler in `auth.controller.ts` that calls `UserModel`, `comparePassword` and `signAccessToken` directly. No service, no repository, no interfaces yet. The helpers in `shared/utils` are plain functions, not abstractions. This is decision #1: we do not add layers before showing why they matter.

### `step0` — Step 156: the fat controller (intentional)

- `recipient.controller.ts` contains inline Zod schemas, direct `RecipientModel` calls, the duplicate-email check, pagination math, the search regex and the soft-delete logic.
- Everything works and is covered by integration tests, but the file is long, repetitive and impossible to unit test without a database.
- Step 156 lists the code smells before tagging.

### `step1` — Step 165: Single Responsibility

What changes:

- New: `shared/utils/ApiError.ts`, `shared/utils/asyncHandler.ts`, `shared/middlewares/validate.ts`
- Upgraded: `shared/middlewares/errorHandler.ts`
- New in recipient: `recipient.validation.ts`, `recipient.service.ts`, `recipient.repository.ts` (a **concrete class** — no interface yet), wiring in `index.ts`
- Slimmed: `recipient.controller.ts`
- Auth gets `auth.service.ts` and a concrete `auth.repository.ts` (Step 164)

What stays the same: the HTTP behavior. All integration tests still pass unchanged — that is the proof the refactor was safe.

### `step2` — Step 173: Dependency Inversion

What changes:

- `recipient.repository.ts` now exports `interface RecipientRepository` and `class MongoRecipientRepository implements RecipientRepository`.
- `RecipientService` receives the repository through its constructor.
- `tests/fakes/InMemoryRecipientRepository.ts` and the first unit tests (Step 170).
- Same for auth: `UserRepository`, `MongoUserRepository`, `InMemoryUserRepository`, `AuthService` unit tests (Step 171).
- Frontend review: no component imports Axios (Step 172).

### `step3a` — Step 184: bulk import with a switch (intentional OCP violation)

- New import module with Multer upload (`shared/middlewares/upload.ts`), CSV and Excel parsing in `import.service.ts`, row validation and `insertMany({ ordered: false })`.
- The service contains a `switch` on the file type. Adding a format means editing the service.
- New Import page on the frontend.

### `step3b` — Step 189: Open/Closed

- `importers/importer.interface.ts` defines `Importer` and `ImportResult`.
- `CsvImporter`, `ExcelImporter` classes, a `Record<FileType, Importer>` registry.
- `JsonImporter` is added **without editing** `import.service.ts`.

### `step4a` — Step 191: a broken importer (intentional LSP violation)

- A bad `ExcelImporter` throws on bad rows and returns a different shape, hidden behind a type cast. TypeScript compiles, but the service breaks at runtime.

### `step4b` — Step 193: Liskov Substitution

- The contract is documented with TSDoc on the interface (Step 192).
- A shared contract test suite (`describe.each` over all importers) proves every importer behaves the same.
- Every importer returns `{ valid, errors }` and never throws for row-level problems.

### `step5` — Step 208: pluggable channels and delivery logs

- Channel module: `MessageSender` interface, `EmailSender` and `SmsSender` mocks, a sender registry, `ChannelService`, `POST /api/messages/send`.
- Delivery module: `DeliveryLog` model, repository interface + Mongo implementation, `GET /api/deliveries`.
- Frontend: Send Message page, Delivery Logs page, delivery history on the details page.

Between `step5` and `step6a`, Phase 27 adds roles: `requireRole('admin')` on write routes (Steps 210–211), `usePermissions` and `RequireRole` on the frontend (Step 212), and friendly 403 handling (Step 213).

### `step6a` — Step 219: a fat dependency (intentional ISP violation)

- Consent model, repository and endpoints exist (Steps 216–217) and the UI has consent toggles (Step 218).
- To enforce consent, the channel service depends on a large `IRecipientService` with more than ten methods, although it only needs one. The test fake must implement all of them.
- Delivery status `skipped` is introduced.

### `step6b` — Step 221: Interface Segregation

- `ConsentChecker` (`consent/consent.checker.ts`) with one method, `isOptedIn(id, channel)`.
- `RoleReader` with one method, `getUserRole(id)`, used by `requireRole`.
- The channel service and `requireRole` depend only on what they use. `FakeConsentChecker` is a few lines.

### Between `step6b` and `step7` (Phase 29)

- Shared test helpers, full integration suites, frontend integration tests, a Postman collection run, a manual checklist and coverage reports (Steps 222–228). The architecture does not change; confidence in it grows.

### `step7` — Step 237: production readiness

- Extended seed script with sample recipients and consents and a `--reset` flag (Step 229).
- Optional transaction around bulk import (Step 230).
- Security hardening: `helmet`, rate limit, strict CORS, limits, no stack traces (Step 231).
- Query and index optimization with `explain()`, compound index, `lean()`, projection (Step 232).
- Frontend route splitting with `React.lazy` and `Suspense` (Step 233).
- Production logging (Step 234), production builds and env config (Step 235).
- Application `README.md` (Step 236), final review and the `step7` tag (Step 237).

### The architecture in one sentence per tag

- `step0` — "It works, but everything is in one file."
- `step1` — "Each file has one reason to change."
- `step2` — "The business rules do not know which database they use."
- `step3a` / `step3b` — "New file formats are added, not edited in."
- `step4a` / `step4b` — "Every importer can replace any other without surprises."
- `step5` — "New channels are plugged in, and every attempt is recorded."
- `step6a` / `step6b` — "Each consumer depends only on the methods it calls."
- `step7` — "It is seeded, hardened, optimized and documented."

---

## 13. Quick architecture interview answers

**"Walk me through your project's architecture."**

"It's a MERN app in TypeScript with separate `frontend` and `backend` folders. The React app is organized into pages, reusable UI components, hooks, context and an API layer, and no component talks to Axios directly. The Express backend is feature-based: each module like `recipient` or `channel` has routes, a controller, a service, a repository and a model, and exposes a small public API through its `index.ts`. Requests go through middleware, Zod validation, a thin controller, a service with the business rules, and a repository that hides Mongoose. Every response uses the same `{ success, data }` or `{ success, error }` envelope."

**"Why did you add a repository layer on top of Mongoose?"**

"Mongoose is already an abstraction, but my services would still depend on it directly. By putting a `RecipientRepository` interface between them, my `RecipientService` only knows about methods like `findByEmail` and `create`. In tests I pass an `InMemoryRecipientRepository`, so I can test the duplicate-email rule, soft delete and pagination in milliseconds without a database. I introduced it only after I felt the pain in the fat controller — you can see the change with `git diff step1 step2`."

**"How do you do dependency injection without a library?"**

"Each class takes its dependencies as constructor parameters typed with interfaces. The module's `index.ts` is the composition root: it creates the Mongo repository, passes it to the service, passes the service to the controller and exports the router. Tests skip `index.ts` and build the service with fakes instead. For a project this size, that is simpler and more transparent than a DI container."
