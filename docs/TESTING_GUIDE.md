# Testing Guide: Recipient Management System

This guide explains how the project is tested, why, and what to test after each feature. It covers:

1. Testing philosophy
2. The testing pyramid applied to this project
3. Tools, setup, config files and scripts
4. Unit vs integration vs component tests
5. Fakes vs mocks vs stubs
6. In-memory repositories
7. API testing with Supertest
8. Frontend component testing
9. Contract tests
10. Test naming and Arrange-Act-Assert
11. Test data factories and helpers
12. Coverage
13. Manual testing with Postman
14. What to test after each feature (all 30 phases)
15. Common testing mistakes and debugging tips

Related documents: `docs/DEVELOPMENT_ROADMAP.md` (section K of every step lists the exact test cases), `docs/PROJECT_ARCHITECTURE.md` (layers and wiring), `docs/SOLID_NOTES.md` (why fakes become possible after `step2`), `docs/TYPESCRIPT_NOTES.md` (typing fakes and mocks).

"You implement" vs "Claude explains": this guide is **Claude explains**. The tests you actually write are listed in section K of each roadmap step. When a step says "Write tests", the implementation prompt asks Claude to help you write exactly those tests and nothing more.

---

## 1. Testing philosophy

### Test right after each feature

The brief asks for tests **right after each feature**, not at the end. The roadmap follows a simple rhythm:

1. Build a small feature.
2. Test it by hand (browser or Postman).
3. Write automated tests for it.
4. Refactor with the tests as a safety net.
5. Commit.

Testing early has three benefits you will feel in this project:

- **Refactors become safe.** The SRP refactor (`step0` → `step1`) changes almost every recipient file. The integration tests written in Phases 11–20 prove the HTTP behavior did not change.
- **Bugs are found while the code is fresh.** A failing test five minutes after writing the code is easy to fix. The same bug three phases later is not.
- **Tests document behavior.** "should return 409 when the email already exists" tells an interviewer — and future you — what the API promises.

### What a good test in this project looks like

- It tests **behavior** (what goes in, what comes out, what is saved), not implementation details (which private function was called).
- It is **independent**: it creates its own data and does not depend on test order.
- It is **fast**: unit tests in milliseconds, integration tests in well under a second each.
- It **fails for one clear reason**, and the name tells you which.

### What we do not test

- Third-party libraries themselves (Express routing, Mongoose casting, Zod internals).
- Tailwind class names or exact styling.
- Trivial code with no logic (a component that only renders static text, beyond one smoke test).

---

## 2. The testing pyramid applied here

```text
             /\
            /  \      Manual end-to-end checks
           /    \     (Postman collection runner + UI checklist, Step 227)
          /------\
         /        \   Integration tests
        /          \  Backend: Supertest + mongodb-memory-server
       /            \ Frontend: page-level tests with mocked API modules
      /--------------\
     /                \  Unit and component tests
    /                  \ Services with fakes, importers, senders, utils,
   /                    \ hooks, UI components
  /----------------------\
```

- **Base: many fast unit and component tests.** `RecipientService` with `InMemoryRecipientRepository` (Step 170), `AuthService` (Step 171), importers (Steps 189, 192), senders and channel service (Step 202), `useDebounce` (Step 134), `Button`, `TextInput`, `Pagination`, `TagInput`.
- **Middle: integration tests.** Every endpoint is tested through HTTP with Supertest against an in-memory MongoDB (from Step 55). On the frontend, page tests render a whole page with routing and a mocked API module (Steps 112, 226).
- **Top: few manual end-to-end checks.** There is **no browser automation tool** in the stack (no Playwright or Cypress — decision #8). Phase 29 uses a Postman collection run and a written UI checklist instead. Adding Playwright later is a good next step.

Step 222 reviews this pyramid and looks for gaps before the Phase 29 test work.

Why this shape: unit tests are cheap and pinpoint failures; integration tests prove the pieces fit; manual checks catch what automated tests miss (layout, real browser behavior). Too many slow top-level tests make the suite slow and flaky; too few integration tests let wiring bugs slip through.

---

## 3. Tools, setup, config files and scripts

### 3.1 Backend

Tools:

- **Jest** — test runner, assertions, mocks
- **ts-jest** — lets Jest run TypeScript directly
- **Supertest** — sends HTTP requests to the Express `app` without opening a port
- **mongodb-memory-server** — starts a real MongoDB in memory for each test run (decision #6). It is the only extra test dependency, and it is justified because integration tests must never touch the dev database `recipient_management`.

Set up in:

- Step 45 — Jest, ts-jest, Supertest; first test for `GET /api/health`
- Step 55 — `mongodb-memory-server` and `tests/helpers/testDb.ts`
- Step 223 — shared helpers extended: `testDb.ts`, `authHelper.ts`, `factories.ts`

Config file: `backend/jest.config.ts`. A typical shape:

```ts
// backend/jest.config.ts
import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  clearMocks: true,
};

export default config;
```

Folders:

- `backend/tests/unit/**` — no database, no HTTP
- `backend/tests/integration/**` — Supertest + in-memory MongoDB
- `backend/tests/fakes/` — `InMemoryRecipientRepository.ts`, `InMemoryUserRepository.ts`, `FakeSender.ts`, `FakeConsentChecker.ts`
- `backend/tests/helpers/` — `testDb.ts`, `authHelper.ts`, `factories.ts`
- `backend/tests/fixtures/` — sample CSV, XLSX and JSON files for import tests

Scripts (from `backend/package.json`):

- `npm test` — runs all Jest tests
- `npm run test:unit` — only `tests/unit`
- `npm run test:integration` — only `tests/integration`
- `npm run typecheck` — `tsc --noEmit` (tests are type-checked too)

Coverage (Step 228) is run with `npm test -- --coverage`, or with a dedicated script you add in that step.

### 3.2 Frontend

Tools:

- **Vitest** — test runner that shares Vite's config and transforms
- **React Testing Library (RTL)** — renders components and queries them the way a user would
- **@testing-library/user-event** — simulates realistic typing and clicking
- **@testing-library/jest-dom** — matchers like `toBeInTheDocument()`, `toBeDisabled()`, `toHaveAccessibleName()`
- **jsdom** — a browser-like environment in Node

Set up in Step 15 with a first smoke test.

Config:

- The `test` block in `frontend/vite.config.ts` sets `environment: "jsdom"`, `setupFiles: "./src/test/setup.ts"` and `globals: true` (or import `describe/it/expect` from `vitest` explicitly).
- `frontend/src/test/setup.ts` imports `@testing-library/jest-dom/vitest` and runs `cleanup` after each test if globals are off.

Tests live **next to the code**: `components/ui/Button.test.tsx`, `hooks/useDebounce.test.ts`, `pages/RecipientListPage.test.tsx`.

Scripts (from `frontend/package.json`):

- `npm test` — `vitest run` (once, for CI and checklists)
- `npm run test:watch` — Vitest in watch mode while you work
- `npm run typecheck`

Coverage (Step 228) uses `vitest run --coverage` with the V8 provider.

---

## 4. Unit vs integration vs component tests

### Unit tests (backend)

- **What:** one class or function, with its dependencies replaced by fakes.
- **Where:** `backend/tests/unit/`
- **Examples:**
  - `RecipientService` with `InMemoryRecipientRepository` — duplicate email throws, soft delete works, pagination works, not found (Step 170)
  - `AuthService` with `InMemoryUserRepository` — wrong password and unknown email give the same error (Step 171)
  - `CsvImporter`, `ExcelImporter`, `JsonImporter` with fixture buffers (Steps 189, 192–193)
  - `EmailSender`, `SmsSender`, `ChannelService` with `FakeSender` (Step 202)
  - `ChannelService` with `FakeConsentChecker` (Step 221)
  - small utils: `escapeRegex` (Step 132), `signAccessToken` / `verifyAccessToken` (Step 72)
- **Not possible before `step2`.** At `step0` and `step1`, the service creates its own Mongoose-backed repository, so you cannot test it without a database. That pain is exactly what Step 166 discusses.

### Integration tests (backend)

- **What:** a real HTTP request through the real `app` — middleware, validation, controller, service, repository, Mongoose — against a real (in-memory) MongoDB.
- **Where:** `backend/tests/integration/`
- **Examples:** health check (Step 45), login (Step 55), `/me` and the auth middleware (Step 72), create recipient (Step 107), list and pagination (Steps 122, 128), details (Step 146), edit (Step 150), soft delete (Step 155), role 403s (Step 211), full lifecycle suite (Step 224), import/messaging/consent/roles (Step 225).
- **Why both:** unit tests prove the rules; integration tests prove the wiring (routes mounted, middleware order, status codes, envelope shape, indexes).

### Component tests (frontend)

- **What:** render one component (or a small tree), interact like a user, check what is on screen.
- **Examples:** `TextInput` shows its label and error (Step 19), `Button` forwards `disabled` and `type` (Step 22), login form shows required errors (Step 31), `TagInput` adds and removes chips (Step 99), `Pagination` disables Prev on page 1 (Step 128), `useDebounce` with fake timers (Step 134).

### Integration tests (frontend)

- **What:** render a whole page with routing and context, with the **API module mocked**, and test a user flow.
- **Examples:** login → redirect to dashboard (Step 67), `ProtectedRoute` redirect (Step 82), create recipient → toast → list (Step 112), search + filter + pagination on the list page (Step 226).

---

## 5. Fakes vs mocks vs stubs

All three are "test doubles": stand-ins for real dependencies.

- **Stub** — returns canned answers. No logic, no memory. "Whenever `isOptedIn` is called, return `false`."
- **Fake** — a working, simplified implementation. It has real behavior, but takes shortcuts (memory instead of a database). `InMemoryRecipientRepository` really stores, finds and soft-deletes recipients.
- **Mock** — a double that **records calls** so you can assert on them ("was `createRecipient` called with these arguments?"). `vi.fn()` and `jest.fn()` create mocks; `vi.mock()` replaces a whole module with mocks.

How this project uses them:

- **Backend unit tests prefer fakes**, written by hand in `backend/tests/fakes/`. They implement the same interface as the real class, so TypeScript checks they stay in sync. They make tests read like real usage.
- **Frontend tests use mocks** of API modules with `vi.mock(...)`, because we want to control what "the server" returns and check what was sent.
- **Stubs** appear inside fakes or as tiny inline objects when only one answer matters.

### Example: a fake (backend)

```ts
// backend/tests/fakes/FakeSender.ts (Step 202)
import type { MessageSender, Channel, SendResult } from "../../src/modules/channel/senders/sender.interface";
import type { Recipient } from "../../src/modules/recipient";

export class FakeSender implements MessageSender {
  readonly sent: { to: string; message: string }[] = [];

  constructor(
    readonly channel: Channel,
    private readonly failFor: string[] = [],
  ) {}

  async send(to: Recipient, message: string): Promise<SendResult> {
    if (this.failFor.includes(to.id)) {
      return { recipientId: to.id, status: "failed", error: "Fake failure" };
    }
    this.sent.push({ to: to.id, message });
    return { recipientId: to.id, status: "sent", messageId: `fake-${this.sent.length}` };
  }
}
```

### Example: a stub-like fake for ISP (Step 221)

```ts
// backend/tests/fakes/FakeConsentChecker.ts
import type { ConsentChecker } from "../../src/modules/consent";
import type { Channel } from "../../src/modules/channel/senders/sender.interface";

export class FakeConsentChecker implements ConsentChecker {
  constructor(private readonly optedOut: Set<string> = new Set()) {}

  async isOptedIn(recipientId: string, channel: Channel): Promise<boolean> {
    return !this.optedOut.has(`${recipientId}:${channel}`);
  }
}
```

Compare this with `step6a` (Step 219), where the channel service depended on a fat `IRecipientService` with more than ten methods: the fake had to implement every one of them, mostly as `throw new Error("not used")`. After `step6b`, the fake is the few lines above. That shrinking fake is the visible benefit of ISP.

### Example: a mock (frontend)

```ts
// frontend/src/pages/RecipientFormPage.test.tsx (Step 112)
import { vi } from "vitest";
import * as recipientsApi from "../api/recipients.api";

vi.mock("../api/recipients.api");

const createRecipientMock = vi.mocked(recipientsApi.createRecipient);

createRecipientMock.mockResolvedValue({
  id: "r1",
  name: "Ana Silva",
  email: "ana@example.com",
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

// ... after submitting the form:
expect(createRecipientMock).toHaveBeenCalledWith({
  name: "Ana Silva",
  email: "ana@example.com",
  tags: [],
});
```

`vi.mocked(...)` gives the mock the right TypeScript type, so `mockResolvedValue` only accepts a real `Recipient`. No `any`.

### When to use which

- You want to test business rules with realistic data → **fake**.
- You only need a dependency to return one fixed answer → **stub**.
- You need to check **that** something was called and **with what** (for example, "the form sent only changed fields" in Step 149) → **mock**.
- Prefer checking **results** over checking **calls**. Over-mocking makes tests break on harmless refactors.

---

## 6. In-memory repositories

An in-memory repository is a fake that implements the repository interface with a plain array or `Map`. It is the reason unit tests become possible at `step2`.

```ts
// backend/tests/fakes/InMemoryRecipientRepository.ts (Step 169, simplified)
import type { RecipientRepository } from "../../src/modules/recipient/recipient.repository";
import type { Recipient, RecipientInput } from "../../src/modules/recipient/recipient.types";

export class InMemoryRecipientRepository implements RecipientRepository {
  private items: (Recipient & { isDeleted: boolean })[] = [];
  private nextId = 1;

  async findById(id: string): Promise<Recipient | null> {
    return this.items.find((r) => r.id === id && !r.isDeleted) ?? null;
  }

  async findByEmail(email: string): Promise<Recipient | null> {
    // a soft-deleted recipient still owns its email (project rule, see PROJECT_ARCHITECTURE.md 8.3)
    return this.items.find((r) => r.email === email) ?? null;
  }

  async create(input: RecipientInput): Promise<Recipient> {
    const now = new Date();
    const recipient = {
      id: String(this.nextId++),
      ...input,
      isDeleted: false,
      createdAt: now,
      updatedAt: now,
    };
    this.items.push(recipient);
    return recipient;
  }

  async softDelete(id: string): Promise<boolean> {
    const found = this.items.find((r) => r.id === id && !r.isDeleted);
    if (!found) return false;
    found.isDeleted = true;
    return true;
  }

  // list(...) applies search, skip and limit to the array
}
```

Guidelines:

- The fake must follow the **same rules** as the Mongo implementation (exclude soft-deleted items on reads, newest first, email uniqueness rule). If the two disagree, unit tests pass while production fails. Integration tests are your check that the Mongo version behaves the same.
- `implements RecipientRepository` makes TypeScript complain the moment the interface gets a new method.
- Keep fakes simple. They do not need indexes, transactions or perfect regex parity — just the behavior the service relies on.
- Create a **new** fake in each test (or in `beforeEach`) so tests do not share state.

`InMemoryUserRepository` (Step 171) follows the same pattern for `AuthService`.

---

## 7. API testing with Supertest

### 7.1 Database helper

```ts
// backend/tests/helpers/testDb.ts (Step 55, extended in Step 223)
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongo: MongoMemoryServer | undefined;

export async function connectTestDb(): Promise<void> {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

export async function clearTestDb(): Promise<void> {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export async function closeTestDb(): Promise<void> {
  await mongoose.disconnect();
  await mongo?.stop();
}
```

Each integration test file uses:

```ts
beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);
```

Important: unique indexes are built asynchronously. If a duplicate-email test is flaky, call `await RecipientModel.init()` (or `syncIndexes()`) in `beforeAll` so the index exists before the test runs.

### 7.2 Auth token helper

```ts
// backend/tests/helpers/authHelper.ts (Step 223)
import request from "supertest";
import { app } from "../../src/app";
import { UserModel } from "../../src/modules/auth/auth.model";
import { hashPassword } from "../../src/shared/utils/password";
import type { Role } from "../../src/modules/auth/auth.types";

async function createUserAndLogin(role: Role): Promise<string> {
  const email = `${role}@test.com`;
  const password = "Password@123";
  await UserModel.create({
    name: role,
    email,
    role,
    passwordHash: await hashPassword(password),
  });

  const res = await request(app).post("/api/auth/login").send({ email, password });
  const body: unknown = res.body;
  if (
    typeof body !== "object" || body === null ||
    !("data" in body) || typeof body.data !== "object" || body.data === null ||
    !("token" in body.data) || typeof body.data.token !== "string"
  ) {
    throw new Error("Login failed in test helper");
  }
  return body.data.token;
}

export const getAdminToken = (): Promise<string> => createUserAndLogin("admin");
export const getViewerToken = (): Promise<string> => createUserAndLogin("viewer");
```

Test helpers may import a module's model directly. The "no cross-module model imports" rule is for application code, not test setup.

Logging in through the real endpoint (instead of signing a token by hand) also proves the login path works. For the middleware tests in Step 72, signing tokens directly with `signAccessToken` (and an already-expired one) is fine and faster.

### 7.3 Example: `POST /api/recipients`

```ts
// backend/tests/integration/recipient.create.test.ts (Step 107, roles added in Step 211)
import request from "supertest";
import { app } from "../../src/app";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/testDb";
import { getAdminToken, getViewerToken } from "../helpers/authHelper";
import { buildRecipientInput } from "../helpers/factories";

describe("POST /api/recipients", () => {
  beforeAll(connectTestDb);
  afterEach(clearTestDb);
  afterAll(closeTestDb);

  it("should create a recipient and return 201 when the input is valid", async () => {
    // Arrange
    const token = await getAdminToken();
    const input = buildRecipientInput({ email: "Ana@Example.com", tags: [" VIP "] });

    // Act
    const res = await request(app)
      .post("/api/recipients")
      .set("Authorization", `Bearer ${token}`)
      .send(input);

    // Assert
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toMatchObject({ email: "ana@example.com", tags: ["vip"] });
    expect(res.body.data).toHaveProperty("id");
  });

  it("should return 409 DUPLICATE_EMAIL when the email already exists", async () => {
    const token = await getAdminToken();
    const input = buildRecipientInput();
    await request(app).post("/api/recipients").set("Authorization", `Bearer ${token}`).send(input);

    const res = await request(app)
      .post("/api/recipients")
      .set("Authorization", `Bearer ${token}`)
      .send(input);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_EMAIL");
  });

  it("should return 400 VALIDATION_ERROR when the name is too short", async () => {
    const token = await getAdminToken();
    const res = await request(app)
      .post("/api/recipients")
      .set("Authorization", `Bearer ${token}`)
      .send(buildRecipientInput({ name: "A" }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("should return 401 when no token is sent", async () => {
    const res = await request(app).post("/api/recipients").send(buildRecipientInput());
    expect(res.status).toBe(401);
  });

  it("should return 403 when a viewer tries to create a recipient", async () => {
    const token = await getViewerToken();
    const res = await request(app)
      .post("/api/recipients")
      .set("Authorization", `Bearer ${token}`)
      .send(buildRecipientInput());
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });
});
```

`res.body` from Supertest is loosely typed by the library. Assertions like `toMatchObject` work at runtime; when you need typed values (like in `authHelper`), narrow from `unknown` as shown above.

What every endpoint suite should cover:

- the happy path with the correct status code and envelope
- validation errors (400)
- auth (401 without token) and roles (403 for viewer on write routes, from Step 211)
- not found (404), including soft-deleted records
- conflicts (409) where relevant
- that sensitive fields (`passwordHash`) are never returned

### 7.4 Uploads with Supertest

```ts
const res = await request(app)
  .post("/api/imports/recipients")
  .set("Authorization", `Bearer ${token}`)
  .attach("file", "tests/fixtures/recipients-valid.csv");
```

`attach` sends multipart form data with the field name `file`, the same as the frontend `FormData` (Step 182).

---

## 8. Frontend component testing

### 8.1 Query by role and label

RTL encourages queries that match how users and assistive technology find elements. Priority order:

1. `getByRole("button", { name: /log in/i })`
2. `getByLabelText(/email/i)`
3. `getByPlaceholderText`, `getByText`
4. `getByTestId` — only as a last resort

If you cannot find an element by role or label, that is often an accessibility bug (a missing `<label htmlFor>` or `aria-label`). The `PasswordInput` toggle (Step 21) uses `aria-label` and `aria-pressed`, so it is findable as `getByRole("button", { name: /show password/i })`.

Query variants:

- `getBy...` — must exist now, throws otherwise
- `queryBy...` — returns `null` if missing (use for "should not be shown")
- `findBy...` — waits for it to appear (async; use after API calls)

### 8.2 user-event

```tsx
// frontend/src/components/auth/LoginForm.test.tsx (Steps 31, 32)
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { LoginForm } from "./LoginForm";

it("should show required errors when the form is submitted empty", async () => {
  const user = userEvent.setup();
  render(<LoginForm onSubmit={vi.fn()} isSubmitting={false} />);

  await user.click(screen.getByRole("button", { name: /log in/i }));

  expect(await screen.findByText(/email is required/i)).toBeInTheDocument();
  expect(screen.getByText(/password is required/i)).toBeInTheDocument();
});
```

- Always `const user = userEvent.setup()` and `await` every interaction.
- user-event types character by character and fires focus/blur, like a real user. `fireEvent` fires a single event and is lower level.

(The props shown for `LoginForm` are illustrative; use whatever props your Step 32 refactor produces.)

### 8.3 Async: `findBy` and `waitFor`

```tsx
it("should show recipients after loading", async () => {
  vi.mocked(recipientsApi.listRecipients).mockResolvedValue({
    items: [buildRecipient({ name: "Ana Silva" })],
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
  });

  renderWithRouter(<RecipientListPage />, { route: "/recipients" });

  expect(screen.getByRole("status")).toBeInTheDocument(); // Spinner
  expect(await screen.findByText("Ana Silva")).toBeInTheDocument();
});
```

`findByText` retries until the text appears or a timeout passes. Use `waitFor(() => expect(...))` when you need to wait for something that is not "an element appears", such as a mock being called.

### 8.4 Mocking API modules

```ts
import { vi } from "vitest";
import * as authApi from "../api/auth.api";

vi.mock("../api/auth.api");

beforeEach(() => {
  vi.mocked(authApi.login).mockReset();
});
```

- `vi.mock` is hoisted to the top of the file, so it runs before imports.
- Mock the **API module**, not Axios. Components and hooks depend on `auth.api.ts` / `recipients.api.ts`, so that is the seam (frontend DIP, Step 172).
- To simulate a server error, reject with something `getErrorMessage` understands, or mock the error message path your component uses:

```ts
vi.mocked(authApi.login).mockRejectedValue(new Error("Invalid email or password"));
```

### 8.5 Rendering with router and providers

Pages need a router (and often `AuthProvider`). Write a tiny helper in `frontend/src/test/` or inside the test file:

```tsx
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";

export function renderWithRouter(ui: ReactElement, { route = "/" } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <Routes>
        <Route path="*" element={ui} />
      </Routes>
    </MemoryRouter>,
  );
}
```

For URL state tests (Steps 127, 141), start at a URL like `/recipients?page=2&search=ana` and assert that the API mock was called with `{ page: 2, search: "ana" }`.

### 8.6 Testing hooks with fake timers: `useDebounce`

```ts
// frontend/src/hooks/useDebounce.test.ts (Step 134)
import { renderHook, act } from "@testing-library/react";
import { vi } from "vitest";
import { useDebounce } from "./useDebounce";

describe("useDebounce", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("should return the new value only after the delay", () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: "a" } },
    );

    rerender({ value: "ab" });
    expect(result.current).toBe("a");

    act(() => {
      vi.advanceTimersByTime(299);
    });
    expect(result.current).toBe("a");

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe("ab");
  });
});
```

- `renderHook` runs a hook inside a test component.
- Fake timers let you move time forward instantly and precisely.
- Wrap timer advances in `act()` because they cause React state updates.
- When combining fake timers with user-event, use `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`.

---

## 9. Contract tests (Step 192)

A contract test is **one test suite run against several implementations of the same interface**. It checks **behavior**, which TypeScript cannot check (see `TYPESCRIPT_NOTES.md`, topic 11, and `SOLID_NOTES.md`, LSP).

```ts
// backend/tests/unit/import/importer.contract.test.ts (Steps 192-193)
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Importer } from "../../../src/modules/import/importers/importer.interface";
import { CsvImporter } from "../../../src/modules/import/importers/csv.importer";
import { ExcelImporter } from "../../../src/modules/import/importers/excel.importer";
import { JsonImporter } from "../../../src/modules/import/importers/json.importer";

const fixture = (name: string): Buffer =>
  readFileSync(path.join(__dirname, "../../fixtures", name));

const cases: [string, Importer, string, string][] = [
  ["CsvImporter", new CsvImporter(), "mixed.csv", "broken.csv"],
  ["ExcelImporter", new ExcelImporter(), "mixed.xlsx", "broken.xlsx"],
  ["JsonImporter", new JsonImporter(), "mixed.json", "broken.json"],
];

describe.each(cases)("%s honors the Importer contract", (_name, importer, mixedFile, brokenFile) => {
  it("should never throw for row-level errors", async () => {
    await expect(importer.parse(fixture(mixedFile))).resolves.toBeDefined();
  });

  it("should return both valid rows and row errors for a mixed file", async () => {
    const result = await importer.parse(fixture(mixedFile));
    expect(result.valid.length).toBeGreaterThan(0);
    expect(result.errors.length).toBeGreaterThan(0);
  });

  it("should report 1-based row numbers that include the header offset", async () => {
    const result = await importer.parse(fixture(mixedFile));
    for (const error of result.errors) {
      expect(error.row).toBeGreaterThanOrEqual(1);
      expect(typeof error.message).toBe("string");
    }
  });

  it("should not throw for a completely broken file", async () => {
    const result = await importer.parse(fixture(brokenFile));
    expect(result.valid).toEqual([]);
    expect(result.errors.length).toBeGreaterThan(0);
  });
});
```

At `step4a` (Step 191), run this suite against the bad `ExcelImporter` and watch it fail. At `step4b` (Step 193), every importer passes. Adding a new importer later (for example an `XmlImporter` practice task) means adding **one line** to `cases`.

The same idea works for senders: run one suite over `EmailSender` and `SmsSender` asserting they never throw and always return a valid `SendResult` (Step 202).

Fixture files live in `backend/tests/fixtures/` (Step 184). Keep them small: a header plus a handful of rows, at least one valid row, one invalid email, one missing name and one duplicate email within the file.

---

## 10. Test naming and Arrange-Act-Assert

### Naming

Use plain-English names that describe behavior. Two accepted styles:

- **"should … when …"** — `it("should return 409 when the email already exists")`
- **Plain statement** — `it("hides the delete button for viewers")`

Pick one style per file and stay consistent. Group with `describe` by unit and method or endpoint:

```ts
describe("RecipientService", () => {
  describe("softDelete", () => {
    it("should mark the recipient as deleted when it exists", async () => {});
    it("should throw NOT_FOUND when the recipient is already deleted", async () => {});
  });
});

describe("GET /api/recipients", () => {
  it("should exclude soft-deleted recipients", async () => {});
});
```

Good test names read like a specification. Bad names: `it("works")`, `it("test 1")`, `it("create")`.

### Arrange-Act-Assert

Every test has three parts, in this order:

- **Arrange** — create data and dependencies
- **Act** — do the one thing you are testing
- **Assert** — check the result

```ts
// backend/tests/unit/recipient/recipient.service.test.ts (Step 170)
it("should return the second page with correct metadata when there are 25 recipients", async () => {
  // Arrange
  const repository = new InMemoryRecipientRepository();
  const service = new RecipientService(repository);
  for (let i = 1; i <= 25; i++) {
    await repository.create(buildRecipientInput({ email: `user${i}@example.com` }));
  }

  // Act
  const page = await service.list({ page: 2, limit: 10 });

  // Assert
  expect(page.items).toHaveLength(10);
  expect(page).toMatchObject({ page: 2, limit: 10, total: 25, totalPages: 3 });
});
```

Rules of thumb:

- One **Act** per test. If you need two acts, you probably need two tests.
- Several asserts are fine when they check one behavior from different angles.
- Arrange through the public API or a factory, not by poking private fields.

---

## 11. Test data factories and helpers (Step 223)

Factories create valid test data with sensible defaults and let each test override only what matters.

```ts
// backend/tests/helpers/factories.ts (Step 223)
import type { RecipientInput } from "../../src/modules/recipient/recipient.types";

let counter = 0;

export function buildRecipientInput(overrides: Partial<RecipientInput> = {}): RecipientInput {
  counter += 1;
  return {
    name: `Recipient ${counter}`,
    email: `recipient${counter}@example.com`,
    tags: [],
    ...overrides,
  };
}
```

Why:

- Tests show only the data that matters: `buildRecipientInput({ name: "A" })` makes it obvious the test is about the name.
- Unique emails by default avoid accidental 409s.
- When the model gains a required field, you update **one** factory, not fifty tests.

Frontend tests use the same idea with a `buildRecipient(overrides)` helper returning a full `Recipient` DTO (with `id`, `createdAt` and `updatedAt` as strings), next to or reusing `frontend/src/mocks/recipients.mock.ts`.

Shared helpers summary (Step 223):

- `tests/helpers/testDb.ts` — connect, clear, close the in-memory database (first created in Step 55, extended here)
- `tests/helpers/authHelper.ts` — `getAdminToken()`, `getViewerToken()`
- `tests/helpers/factories.ts` — `buildRecipientInput()`, and builders for consent and delivery data as needed

Optional seeding helpers such as `createRecipient(token, overrides)` (which calls the API and returns the created recipient) keep the lifecycle suite in Step 224 short.

---

## 12. Coverage (Step 228)

Coverage measures which lines, branches and functions ran during tests.

- Backend: `npm test -- --coverage` (Jest's built-in coverage)
- Frontend: `vitest run --coverage` (V8 provider)

Both produce a text summary and an HTML report (`coverage/` folder — git-ignored).

### Coverage is a goal, not a gate

Step 228 sets thresholds (for example 80% lines for services) as **goals to look at**, not as a build-breaking gate. Reasons:

- 100% coverage does not mean correct. A test can execute a line without asserting anything about it.
- Chasing a number leads to low-value tests (testing getters, snapshotting static markup).
- The useful part of the report is the **uncovered branches**: an untested `catch`, a 404 path nobody exercised, the `skipped` status. Read the HTML report and ask "is this branch important?"

Where high coverage matters most here: services (business rules), importers, senders, the error handler, middleware. Where it matters least: `server.ts`, configuration wiring, purely presentational components.

---

## 13. Manual testing with Postman

Postman is your manual API test tool from Step 46 onward. Files at the project root:

- `postman/RecipientManagement.postman_collection.json`
- `postman/local.postman_environment.json`

Both are exported and committed whenever endpoints are added, so the collection grows with the API.

### Environment

Variables in the `local` environment:

- `baseUrl` = `http://localhost:5000/api`
- `token` = empty at first, filled automatically by the login request
- optional: `recipientId` = filled by the create-recipient request

Requests use `{{baseUrl}}/recipients` and the header `Authorization: Bearer {{token}}` (or the collection-level Bearer auth set to `{{token}}`).

### Saving the token after login (Step 56)

In the **Tests** (post-response script) tab of `POST {{baseUrl}}/auth/login`:

```js
const body = pm.response.json();
pm.test("login succeeded", () => {
  pm.response.to.have.status(200);
  pm.expect(body.success).to.eql(true);
});
if (body.success) {
  pm.environment.set("token", body.data.token);
}
```

Similarly, the create-recipient request can save `pm.environment.set("recipientId", body.data.id)` so details, edit and delete requests can use `{{recipientId}}`.

### Collection runner (Step 227)

Organize the collection in folders in a logical order: Health → Auth → Recipients (create, list, details, edit, delete) → Import → Messages → Deliveries → Consents → Roles (viewer token, expect 403).

Add a small `pm.test` assertion to each request (status code and `success` flag). Then run the whole collection with the **Collection Runner** against the `local` environment. A green run is a fast end-to-end check of the API before a milestone tag.

Tips:

- Run `npm run seed` before the run, so the admin and viewer users exist (and, after Step 229, sample recipients).
- Use unique emails in create requests (for example `{{$timestamp}}@example.com`) so the run can be repeated without 409s.
- File upload requests need `form-data` with a key `file` of type File; the runner needs the file path to be accessible.

### UI checklist

Step 227 also includes a written manual checklist for the browser, for example: log in as admin, create a recipient, search for it, filter by tag, open details, toggle SMS consent off, send an SMS (expect `skipped`), check the delivery logs, log out, log in as viewer, confirm write buttons are hidden, reload a protected page.

---

## 14. What to test after each feature (all 30 phases)

Each bullet references the step where the tests are written. Exact `it(...)` names are in section K of each step in the roadmap.

### Phase 1 — Requirements and application workflow (Steps 1–6)

- No automated tests. Write the feature checklist (Step 1) and API contract (Step 5) so they can later become test cases.

### Phase 2 — Git and project initialization, frontend setup (Steps 7–16)

- Step 15: Vitest + RTL smoke test (`App` renders without crashing).
- Step 14: manually visit each placeholder route.
- Step 16: `AuthLayout` renders its children (can be part of Step 15's suite or a quick check).

### Phase 3 — Login page UI (Steps 17–23)

- Manual checks for each component as it is built.
- Optional small tests: `TextInput` links label and input (Step 19), `PasswordInput` toggles type and `aria-pressed` (Step 21), `Button` forwards `type`, `disabled` and `onClick` (Step 22).
- Formal login tests come in Step 31.

### Phase 4 — Login form validation and behavior (Steps 24–32)

- Step 31: renders fields; shows required errors; shows invalid email error; calls submit handler with values; shows loading state and disables the button.
- Step 32: the same tests still pass after extracting `useLoginForm` and `LoginForm` (that is the refactor's safety net).

### Phase 5 — Backend initialization and MongoDB connection (Steps 33–47)

- Step 45: `GET /api/health` returns 200 and `{ success: true, data: { status: "ok" } }`; unknown route returns 404 envelope.
- Step 42: optional unit test that invalid env (short `JWT_SECRET`) fails validation.
- Step 46: Postman health request.
- Step 47: `npm run lint`, `npm run typecheck`, `npm run build`, start from `dist`.

### Phase 6 — User model and authentication API (Steps 48–57)

- Step 55: login integration tests — valid login returns token and user without `passwordHash`; wrong password → 401 `INVALID_CREDENTIALS`; unknown email → same 401 and same message; malformed body → 400.
- Step 50: run the seed twice and confirm it is idempotent (manual).
- Step 56: Postman login saves the token.

### Phase 7 — Frontend/backend authentication integration (Steps 58–67)

- Step 64: unit test `getErrorMessage` with an Axios error with a response, an Axios network error, an `Error`, and a string.
- Step 67: login page with `vi.mock("../api/auth.api")` — success stores the token and navigates; invalid credentials show the message; network error shows the network message.

### Phase 8 — JWT middleware, protected routes and logout (Steps 68–83)

- Step 72: `/api/auth/me` — no header → 401; malformed header → 401; bad signature → 401; expired token → 401; valid token → 200 with user.
- Step 81: manual login → protected page → reload → logout flow.
- Step 82: `AuthContext` restores the session when a token exists; `useAuth` throws outside the provider; `ProtectedRoute` redirects anonymous users to `/login` and renders children when authenticated; `PublicOnlyRoute` redirects logged-in users.
- Step 83: tests still pass after the DIP refactor.

### Phase 9 — Dashboard and application layout (Steps 84–91)

- Step 91: `Sidebar` marks the active link; `Header` shows the user name and logout calls `logout`; mobile menu toggles; unknown route shows `NotFoundPage`.

### Phase 10 — Recipient creation UI (Steps 92–100)

- Step 99: `RecipientFormPage` shows validation errors (short name, invalid email, invalid phone); `TagInput` adds on Enter and comma, removes chips, dedupes, stops at 10; submit calls the mock create with normalized values; loading state.
- Step 100: tests still pass after introducing `FormField`.

### Phase 11 — Recipient creation API, fat controller (Steps 101–107)

- Step 106: Postman create requests (valid, invalid, duplicate).
- Step 107: integration tests — 201 on valid input; email lowercased and tags normalized; 400 on invalid input; 409 on duplicate email; 401 without token.

### Phase 12 — Recipient creation integration (Steps 108–112)

- Step 112: with `vi.mock("../api/recipients.api")` — success shows a toast and navigates to the list; 409 sets an error on the email field; 400 details map to fields; generic error shows an alert.

### Phase 13 — Recipient listing UI (Steps 113–117)

- Step 117: list renders rows from mock data; tags render as badges; loading shows a spinner; empty state shows; error state shows an alert.
- Step 114: `Table<T>` renders headers and cells from a columns config (can be its own test file).

### Phase 14 — Recipient listing API (Steps 118–122)

- Step 122: `GET /api/recipients` returns newest first; excludes soft-deleted; returns the `Paginated` shape; 401 without token. Postman list request.
- Step 120: `useRecipients` returns loading → data, and loading → error, with the API module mocked.

### Phase 15 — Pagination (Steps 123–128)

- Step 128 (backend): defaults to page 1 / limit 10; `limit` above 100 → 400; `page=0` → 400; `totalPages` correct for 25 items with limit 10; page beyond the end returns empty items.
- Step 128 (frontend): `Pagination` disables Prev on page 1 and Next on the last page; clicking Next updates `?page=` and calls the API with the new page.

### Phase 16 — Search and debouncing (Steps 129–137)

- Step 132: search matches name and email case-insensitively; special characters like `.` or `(` are escaped (`escapeRegex` unit test).
- Step 134: `useDebounce` with fake timers.
- Step 136: search input — typing waits for the debounce, resets the page to 1, updates `?search=`; a slower old response does not overwrite a newer one (AbortController).
- Step 137: tests still pass after the refactor.

### Phase 17 — Filtering (Steps 138–142)

- Step 139: `tag` filter; `createdFrom`/`createdTo` range; `createdFrom > createdTo` → 400; invalid date → 400.
- Step 140: `GET /api/recipients/tags` returns distinct tags from non-deleted recipients.
- Step 142: filters update the URL; "clear filters" resets them; combined search + filter + page are sent to the API.

### Phase 18 — Recipient details (Steps 143–146)

- Step 146 (backend): valid id → 200; invalid ObjectId → 400; missing → 404; soft-deleted → 404.
- Step 146 (frontend): details page shows data; not-found state; error state; link from the list works.

### Phase 19 — Recipient editing (Steps 147–150)

- Step 150 (backend): partial update changes only sent fields; duplicate email of another recipient → 409; same email as self → 200; missing → 404; invalid body → 400.
- Step 150 (frontend): edit mode pre-fills the form; submit sends only changed fields (mock assertion); 409 shows the email error.

### Phase 20 — Soft deletion and the `step0` baseline (Steps 151–156)

- Step 155 (backend): delete sets `isDeleted` and `deletedAt` (check the DB); deleted recipient disappears from list and details; second delete → 404; re-creating with the same email → 409 (documented rule).
- Step 155 (frontend): `ConfirmDialog` cancel does nothing; confirm calls delete and removes the row; error shows a toast.
- Step 156: run the full backend suite before tagging `step0`. These tests are the safety net for Phase 21.

### Phase 21 — Single Responsibility refactor (`step1`) (Steps 157–165)

- Step 159: error handler maps `ApiError`, `ZodError`, duplicate key 11000, `CastError` and unknown errors correctly (unit tests with fake `req`/`res`, or through integration tests).
- Step 160: `validate` middleware returns 400 with details and replaces `req.body` with parsed data.
- Step 165: **all existing integration tests pass without changes**. If you had to change a test's expectations, the refactor changed behavior.

### Phase 22 — Dependency Inversion refactor (`step2`) (Steps 166–173)

- Step 170: `RecipientService` unit tests with `InMemoryRecipientRepository` — duplicate email throws 409; soft delete works; pagination metadata; not found throws 404.
- Step 171: `AuthService` unit tests with `InMemoryUserRepository` — valid login; wrong password and unknown email give the same error.
- Step 172: frontend hooks tested by mocking API modules; confirm no component imports Axios (a quick search).
- Step 173: full suite passes before tagging `step2`.

### Phase 23 — Bulk import and Open/Closed (`step3a`, `step3b`) (Steps 174–189)

- Step 175: upload middleware — wrong type → 415; too large → 413.
- Steps 179–180: row validation — 1-based row numbers with header offset; duplicate emails within the file; emails already in DB reported as row errors; valid rows saved.
- Step 183 (frontend): result message "X imported, Y failed (row N: reason)"; client-side size/type check.
- Step 184: integration tests with fixture CSV and XLSX files; then tag `step3a`.
- Step 189: unit test each importer; `JsonImporter` added with no change to `import.service.ts` (verify with `git diff step3a step3b -- backend/src/modules/import/import.service.ts` after the registry refactor); tag `step3b`.

### Phase 24 — Liskov Substitution refactor (`step4a`, `step4b`) (Steps 190–193)

- Step 191: demonstrate the failing behavior with the bad `ExcelImporter` (a test that shows the service breaking).
- Step 192: shared contract test suite with `describe.each`.
- Step 193: all importers pass the contract suite; tag `step4b`.

### Phase 25 — Email and SMS channels (Steps 194–202)

- Step 202: `EmailSender` returns `sent` with a `messageId` for a valid email; `SmsSender` returns `failed` (never throws) when there is no phone; `ChannelService` with `FakeSender` returns one result per recipient and handles partial failure; unknown recipient ids are reported.
- Step 199: integration test `POST /api/messages/send` — 400 for empty `recipientIds`, more than 100 ids, message over 1000 chars, invalid channel.
- Step 201 (frontend): per-recipient results render; character counter updates.

### Phase 26 — Delivery logs (`step5`) (Steps 203–208)

- Step 204: one log saved per attempt, for both `sent` and `failed`.
- Step 205: `GET /api/deliveries` pagination and filters by channel, status and recipientId.
- Step 206–207 (frontend): logs table, status badges, filters; delivery history on details page.
- Step 208: full suite passes; tag `step5`.

### Phase 27 — Roles and permissions (Steps 209–214)

- Step 211: viewer gets 403 `FORBIDDEN` on create, update, delete, import, send and consent update; admin succeeds; viewer can still read.
- Step 214 (backend): `requireRole` unit tests.
- Step 214 (frontend): `usePermissions().can(...)` per role; write buttons hidden for viewers; `RequireRole` redirects or shows a message; 403 shows a friendly message without logging out (Step 213).

### Phase 28 — Consent management and Interface Segregation (`step6a`, `step6b`) (Steps 215–221)

- Step 217: `GET` consents returns `{ email: true, sms: true }` when no records exist; `PUT` sets one channel; invalid channel → 400; unknown recipient → 404; viewer `PUT` → 403.
- Step 218 (frontend): toggle updates optimistically and rolls back on error.
- Step 219: opted-out recipient gets status `skipped` and a `skipped` log; tag `step6a`. Notice how large the fake for `IRecipientService` is.
- Step 221: channel service tests now use `FakeConsentChecker`; `requireRole` tests use a tiny fake `RoleReader` (including "role changed in DB after token was issued"); tag `step6b`.

### Phase 29 — Integration and end-to-end tests (Steps 222–228)

- Step 222: review the pyramid; list gaps.
- Step 223: shared helpers (`testDb.ts`, `authHelper.ts`, `factories.ts`).
- Step 224: full recipient lifecycle suite (create → list → search → details → edit → delete → 404).
- Step 225: import, messaging, consent and roles integration suites.
- Step 226: frontend integration tests for the list page (search + filter + pagination with a mocked API).
- Step 227: Postman collection runner + written UI checklist.
- Step 228: coverage reports for both sides; read the uncovered branches.

### Phase 30 — Seed data, security, optimization and deployment readiness (`step7`) (Steps 229–237)

- Step 229: run `npm run seed` and `npm run seed -- --reset`; check counts in Compass.
- Step 230: if a replica set is available, test that a failing import inside a transaction saves nothing; otherwise test the fallback path.
- Step 231: login rate limit returns 429 after the limit (integration test with a low limit in the test env, or a manual check); security headers present; 500 responses contain no stack in production mode.
- Step 232: `explain()` shows index use (manual); all tests still pass.
- Step 233: lazy-loaded routes still render (tests may need `findBy` because of `Suspense`).
- Step 235: production builds start and serve.
- Step 237: full test run on both sides, lint, typecheck, Postman run; tag `step7`.

---

## 15. Common testing mistakes and debugging tips

### Open handles ("Jest did not exit one second after the test run has completed")

- Cause: a database connection, in-memory MongoDB server, timer or server still open.
- Fix: `afterAll(closeTestDb)` in every integration file; never call `app.listen()` in tests (that is why `app.ts` and `server.ts` are separate, Step 38).
- Debug: `npx jest --detectOpenHandles` shows what is still open.

### Database state leaking between tests

- Cause: data from one test affects another (a 409 that "should not happen", counts off by one).
- Fix: `afterEach(clearTestDb)`; build unique data with factories; never rely on test order.
- Debug: run the failing test alone with `it.only` or `npx jest path/to/file -t "test name"`. If it passes alone but fails in the suite, you have leaking state.

### Unique index not ready

- Cause: Mongoose builds indexes in the background; a duplicate insert can succeed in a fresh in-memory DB.
- Fix: `await RecipientModel.init()` in `beforeAll`, or check duplicates in the service first (which the service does after `step1`).

### `act(...)` warnings in React tests

- Cause: a state update happened after the test finished or outside RTL's awareness — usually an async effect (API call) resolving after the assertion.
- Fix: `await` the final UI state with `findBy...` or `waitFor`; `await` every user-event call; advance fake timers inside `act()`.
- Do not silence the warning; it usually points to a missing `await`.

### Timers

- Forgetting `vi.useRealTimers()` in `afterEach` makes later tests hang.
- Mixing fake timers with user-event without `advanceTimers` makes typing hang.
- In Jest backend tests, prefer real timers; if you mock `setTimeout`, restore it.

### Mocks that leak

- `vi.mock` applies to the whole file. Reset per test with `mockReset()` / `vi.resetAllMocks()` in `beforeEach`, or set `clearMocks: true` (Jest) / `mockReset: true` (Vitest config).
- A mock that returns `undefined` by default makes code fail with confusing errors like "cannot read properties of undefined (reading 'items')". Always give API mocks a resolved value.

### Testing implementation details

- Asserting on internal state, CSS classes or the number of renders makes tests break on harmless refactors. Assert on what the user sees and what the API returns.

### Flaky async assertions

- `getBy` immediately after an action that triggers an API call → fails sometimes. Use `findBy`.
- Hard-coded `setTimeout(…, 500)` in tests → slow and flaky. Use `findBy`, `waitFor` or fake timers.

### TypeScript in tests

- Tests are type-checked by `npm run typecheck`. Do not use `any` in tests either; use `vi.mocked(fn)`, factory functions and `unknown` narrowing.
- If ts-jest is slow, it is usually type-checking; that is acceptable for this project size.

### Windows-specific tips

- `mongodb-memory-server` downloads a MongoDB binary on first run. If the first test run times out, increase the Jest timeout for that run (`jest.setTimeout(60_000)` in the helper) or run it once to cache the binary.
- Use `path.join(__dirname, ...)` for fixture paths instead of hard-coded slashes.

### General debugging routine

1. Read the **first** failure, not the last.
2. Run that one test alone.
3. Print the actual response: `console.log(res.status, JSON.stringify(res.body, null, 2))`, or `screen.debug()` in RTL.
4. Check the Arrange: is the data really what you think?
5. Check the wiring: is the route mounted, the middleware order right, the mock defined?
6. Remove the debug output before committing.

---

## Interview answer: "How do you test your MERN project?"

"I follow the testing pyramid. At the base I have fast unit tests: my services depend on repository interfaces, so I test them with in-memory fakes like `InMemoryRecipientRepository` — for example, that a duplicate email throws a 409 and that pagination metadata is correct. I also have a shared contract test that runs the same expectations against all my importers, because TypeScript can't check behavior. In the middle I have integration tests with Supertest and `mongodb-memory-server`, which go through the real Express app — middleware, validation, roles — against an in-memory database, so I never touch my dev data. On the frontend I use Vitest and React Testing Library, query by role and label, and mock the API modules rather than Axios. On top, I run a Postman collection and a short manual checklist before each milestone. I write tests right after each feature, so when I refactored the fat controller into layers, the unchanged integration tests proved I didn't break anything."
