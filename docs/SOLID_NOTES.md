# SOLID Notes: Recipient Management System

This document explains each SOLID principle through the real before → after refactors in this project.
You do not learn SOLID here from definitions. You learn it from code you wrote yourself, that felt
painful, and that you then fixed.

Every principle has its own section with:

- the problem in the *before* tag, with exact file names
- a short **Before** snippet
- what changed
- the TypeScript interfaces involved
- a short **After** snippet
- how it is wired (the module's `index.ts`)
- the tests that prove it
- the benefits
- the trade-offs, and when NOT to apply the principle
- the `git diff` commands to study the change
- a 30–40 second interview answer in first person

The snippets are illustrations for learning. They are short on purpose and are not full
implementations of a step. The real code is written in the steps of `DEVELOPMENT_ROADMAP.md`.

---

## How to use this document with git tags

Every SOLID milestone has a *before* tag and an *after* tag. They are annotated tags on the single
`main` branch, and they are never squashed, amended or rebased. That is what makes them useful: you can
compare them at any time.

List all milestone tags:

```bash
git tag -l "step*"
```

See every commit with its tags next to it:

```bash
git log --oneline --decorate
```

Read the message of a tag (who created it and why):

```bash
git show step1 --stat
```

Compare a *before* tag with an *after* tag:

```bash
git diff step0 step1
```

Limit a diff to one file or one folder:

```bash
git diff step0 step1 -- backend/src/modules/recipient/recipient.controller.ts
```

Look at the code as it was at a tag (read-only):

```bash
git checkout step0
# look around, run the tests, read the files
git checkout main
```

Checking out a tag puts you in "detached HEAD" mode. That is fine for reading. Do not commit there.
Always go back with `git checkout main` before you continue the roadmap.

A good study routine for each principle:

1. Read the "Problem" part below.
2. Run the `git diff` command for that principle.
3. Open the *before* version of the main file and find the smell yourself.
4. Read the "After" part and compare it with the diff.
5. Say the interview answer out loud, without reading it, until it feels natural.

---

## Milestone timeline

These are all the milestone tags, in the order you create them. The step number is the step that
creates the tag.

- `step0` — Step 156 — "step0: basic recipient CRUD (fat controller - intentional)"
  - Built in Phases 11–20 (Steps 101–156). All recipient logic lives in the controller on purpose.
- `step1` — Step 165 — "step1: SRP - split recipient into validation/service/repository"
  - Built in Phase 21 (Steps 157–165). Auth also gets SRP in Step 164.
- `step2` — Step 173 — "step2: DIP - depend on RecipientRepository interface + unit tests"
  - Built in Phase 22 (Steps 166–173). Auth also gets DIP in Step 171. Frontend DIP review in Step 172.
- `step3a` — Step 184 — "step3a: bulk import with switch on file type (OCP violation - intentional)"
  - Built in Phase 23 (Steps 174–184).
- `step3b` — Step 189 — "step3b: OCP - Importer interface + registry, JsonImporter added without editing the service"
  - Built in Phase 23 (Steps 185–189).
- `step4a` — Step 191 — "step4a: LSP violation - ExcelImporter breaks the contract (intentional)"
  - Built in Phase 24 (Steps 190–191).
- `step4b` — Step 193 — "step4b: LSP - all importers honor the ImportResult contract"
  - Built in Phase 24 (Steps 192–193).
- `step5` — Step 208 — "step5: pluggable channels + delivery logs"
  - Built in Phases 25–26 (Steps 194–208). OCP and LSP again, this time for message senders.
- `step6a` — Step 219 — "step6a: fat IRecipientService dependency (ISP violation - intentional)"
  - Built in Phase 28 (Steps 215–219).
- `step6b` — Step 221 — "step6b: ISP - ConsentChecker and RoleReader"
  - Built in Phase 28 (Steps 220–221).
- `step7` — Step 237 — "step7: seed, transactions, production readiness"
  - Built in Phases 29–30 (Steps 222–237). No new principle; it is the final, polished version.

Principle → tags at a glance:

- **SRP**: `step0` → `step1`
- **DIP**: `step1` → `step2`
- **OCP**: `step3a` → `step3b`, and again for senders in `step5`
- **LSP**: `step4a` → `step4b`, and again for senders in `step5`
- **ISP**: `step6a` → `step6b`

Why this order? Each principle solves a problem that the previous refactor makes visible. SRP gives you
a service and a repository. Then you notice the service cannot be unit tested without MongoDB, so DIP
comes next. A new feature (import) brings a growing `switch`, so OCP comes next. Once you have
several importers behind one interface, you discover that "implements the interface" is not enough,
so LSP comes next. Finally, consent and roles show that a big interface hurts its consumers, so ISP comes last.

> **Order rule used in this project:** never introduce an abstraction before showing the problem it
> solves. That is why auth (Phase 6) is built simply with no service, repository or interfaces, and
> is refactored later in Step 164 (SRP) and Step 171 (DIP), right after you have felt the problem in
> the recipient module.

---

## 1. Single Responsibility Principle (SRP): `step0` → `step1`

**Short definition:** a module should have one reason to change. In practice: one piece of code
should serve one "owner" or one kind of decision.

### The problem in `step0`

At `step0` (Step 156) almost all recipient logic lives in one file:

- `backend/src/modules/recipient/recipient.controller.ts` — the fat controller
- `backend/src/modules/recipient/recipient.routes.ts` — mounts the handlers under `/api/recipients`
- `backend/src/modules/recipient/recipient.model.ts` — the Mongoose model, used directly by the controller

Inside the controller you find (Step 157 lists them):

- inline Zod schemas for create, update and the list query (Steps 104, 124, 139, 147)
- direct `RecipientModel` calls (`find`, `countDocuments`, `create`, `findOneAndUpdate`)
- the duplicate-email check plus a `catch` for the E11000 race (Step 105)
- pagination math: `skip = (page - 1) * limit`, `totalPages = Math.ceil(total / limit)` (Step 125)
- the search regex with `escapeRegex` (Step 132)
- soft-delete logic (`isDeleted: true`, `deletedAt`) (Step 152)
- hand-written `res.status(...).json(...)` error responses repeated in every handler
- `try/catch` in every handler

This file has many reasons to change: the HTTP format changes, a validation rule changes, a business
rule changes, or the database query changes. Every change touches the same file, and every test of it
needs a real HTTP request and a real database.

### Before (`step0`)

```ts
// backend/src/modules/recipient/recipient.controller.ts (step0 — intentionally fat)
const createSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
});

export async function createRecipient(req: Request, res: Response): Promise<void> {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input" } });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const existing = await RecipientModel.findOne({ email });
  if (existing) {
    res.status(409).json({ success: false, error: { code: "DUPLICATE_EMAIL", message: "Email already exists" } });
    return;
  }
  const tags = [...new Set(parsed.data.tags.map((tag) => tag.toLowerCase()))];
  const recipient = await RecipientModel.create({ ...parsed.data, email, tags });
  res.status(201).json({ success: true, data: recipient });
}
```

Now imagine `listRecipients`, `getRecipient`, `updateRecipient` and `deleteRecipient` in the same
file, each with its own schema, its own error JSON and its own database calls.

### What changed

Phase 21 splits the controller into four responsibilities, plus shared error utilities:

- **Step 158** — `src/shared/utils/ApiError.ts` (an error with `statusCode`, `code`, `message`) and
  `src/shared/utils/asyncHandler.ts` (forwards rejected promises to `next`).
- **Step 159** — `src/shared/middlewares/errorHandler.ts` now turns `ApiError`, `ZodError` (→ 400),
  duplicate key 11000 (→ 409) and `CastError` (→ 400) into the standard error envelope.
- **Step 160** — `src/shared/middlewares/validate.ts` (`validate({ body?, query?, params? })`) and
  `recipient.validation.ts` holds the Zod schemas.
- **Step 161** — `recipient.repository.ts` with a concrete `RecipientRepository` class that wraps
  `RecipientModel`. No interface yet (that is DIP, the next milestone).
- **Step 162** — `recipient.service.ts` with the business rules: duplicate email, soft delete,
  pagination metadata.
- **Step 163** — a thin `recipient.controller.ts`, and wiring in the module's `index.ts`.
- **Step 164** — the same split for auth: `auth.service.ts`, `auth.repository.ts` (concrete
  `UserRepository` class), thin `auth.controller.ts`.
- **Step 165** — run all tests, study the diff, tag `step1`.

Each file now has one reason to change:

- `recipient.validation.ts` changes when an **input rule** changes.
- `recipient.controller.ts` changes when the **HTTP contract** changes.
- `recipient.service.ts` changes when a **business rule** changes.
- `recipient.repository.ts` changes when the **database query** changes.
- `errorHandler.ts` changes when the **error response format** changes.

### TypeScript types involved

SRP does not need new interfaces yet. The useful types are:

```ts
// recipient.validation.ts
export const createRecipientSchema = z.object({ /* same rules as before */ });
export type CreateRecipientInput = z.infer<typeof createRecipientSchema>;

// shared/utils/ApiError.ts
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}
```

### After (`step1`)

```ts
// recipient.routes.ts
router.post("/", validate({ body: createRecipientSchema }), asyncHandler(controller.create));

// recipient.controller.ts — only HTTP in, HTTP out
export class RecipientController {
  constructor(private readonly service: RecipientService) {}

  create = async (
    req: Request<Record<string, string>, unknown, CreateRecipientInput>,
    res: Response,
  ): Promise<void> => {
    const recipient = await this.service.create(req.body);
    res.status(201).json({ success: true, data: recipient });
  };
}

// recipient.service.ts — only business rules
export class RecipientService {
  private readonly repo = new RecipientRepository(); // concrete on purpose; fixed by DIP in step2

  async create(input: CreateRecipientInput): Promise<Recipient> {
    const email = input.email.toLowerCase();
    if (await this.repo.findByEmail(email)) {
      throw new ApiError(409, "DUPLICATE_EMAIL", "A recipient with this email already exists");
    }
    return this.repo.create({ ...input, email, tags: normalizeTags(input.tags) });
  }
}
```

Notice the comment on `new RecipientRepository()`. That line is the seed of the next problem.

### How it is wired

```ts
// backend/src/modules/recipient/index.ts (step1)
const service = new RecipientService();
const controller = new RecipientController(service);
export const recipientRouter = createRecipientRouter(controller);
```

`app.ts` mounts `recipientRouter` under `/api/recipients`. No other module imports the controller,
service or model directly. They go through `index.ts`.

### The tests that prove it

At `step1` there are still no unit tests for the service (it creates its own repository, so it needs
MongoDB). The proof is that **the existing integration tests still pass without changes**:

- `backend/tests/integration/recipient.create.test.ts` (Step 107) — `it("returns 201 and the new recipient")`,
  `it("returns 409 DUPLICATE_EMAIL for an existing email")`, `it("returns 400 VALIDATION_ERROR for a bad email")`
- the list, details, update and delete integration tests from Steps 122, 146, 150 and 155
- the login integration tests from Step 55 (after the auth SRP in Step 164)

A refactor changes structure, not behavior. Green integration tests before and after are your
safety net.

### Benefits

- Each file is short and easy to read. You find a rule by its kind, not by scrolling.
- Error handling is written once in `errorHandler.ts` instead of in every handler.
- Validation is declarative in the route: you see the rules at the door.
- The service can now be reused by other modules (import and messaging use it later).
- It prepares DIP: you cannot invert a dependency that is not separated yet.

### Trade-offs and when NOT to apply it

- More files and more indirection. For a tiny script or a prototype, a single handler is fine.
- Do not split "per function". SRP is about reasons to change, not about having one function per file.
- If a module has no business rules (for example `GET /api/health`), a service and repository would be
  empty ceremony. The health route stays a small handler.
- That is why auth was built simply in Phase 6: there was nothing to separate until it grew.

### Git commands

```bash
git diff step0 step1
git diff step0 step1 -- backend/src/modules/recipient/recipient.controller.ts
git diff step0 step1 -- backend/src/shared
git diff step0 step1 --stat
```

### Interview answer (30–40 seconds)

> "In my Recipient Management System I first built recipient CRUD with everything inside the
> controller on purpose, and tagged it `step0`. The controller had Zod schemas, Mongoose calls, the
> duplicate-email rule, pagination math and error JSON all mixed together. Then I applied the Single
> Responsibility Principle: validation moved to a `validate` middleware, business rules to
> `RecipientService`, database access to a repository, and error formatting to one central error
> handler with `ApiError` and `asyncHandler`. Each file now has one reason to change. My integration
> tests passed unchanged before and after, which proved the refactor did not change behavior."

---

## 2. Dependency Inversion Principle (DIP): `step1` → `step2`

**Short definition:** high-level code (business rules) should not depend on low-level code
(database details). Both should depend on an abstraction, and the high-level side owns that abstraction.

### The problem in `step1`

Files involved at `step1`:

- `backend/src/modules/recipient/recipient.service.ts` — creates `new RecipientRepository()` inside itself
- `backend/src/modules/recipient/recipient.repository.ts` — a concrete class that uses `RecipientModel`
- `backend/src/modules/auth/auth.service.ts` and `auth.repository.ts` — the same pattern for users

Step 166 asks: "How do I test that a duplicate email throws 409, without MongoDB?" You cannot. The
service is welded to Mongoose through the concrete class. Every test of a business rule must start a
database, which is slow and hides the real question (is the *rule* correct?).

### Before (`step1`)

```ts
// recipient.service.ts (step1)
import { RecipientRepository } from "./recipient.repository"; // concrete class

export class RecipientService {
  private readonly repo = new RecipientRepository(); // the service chooses its own database

  async softDelete(id: string): Promise<void> {
    const deleted = await this.repo.softDelete(id);
    if (!deleted) throw new ApiError(404, "NOT_FOUND", "Recipient not found");
  }
}
```

### What changed

- **Step 167** — `recipient.repository.ts` now exports `interface RecipientRepository`, and the
  concrete class is renamed to `MongoRecipientRepository implements RecipientRepository`.
- **Step 168** — `RecipientService` receives the repository through its constructor. Wiring moves to
  `index.ts`.
- **Step 169** — `backend/tests/fakes/InMemoryRecipientRepository.ts` implements the same interface with
  an array.
- **Step 170** — `RecipientService` unit tests run against the fake.
- **Step 171** — the same for auth: `UserRepository` interface, `MongoUserRepository`,
  `InMemoryUserRepository`, and `AuthService` unit tests.
- **Step 172** — frontend DIP review (see the Frontend section below).
- **Step 173** — study the diff and tag `step2`.

### The interface

```ts
// backend/src/modules/recipient/recipient.repository.ts
export interface RecipientRepository {
  create(data: NewRecipient): Promise<Recipient>;
  findById(id: string): Promise<Recipient | null>;
  findByEmail(email: string): Promise<Recipient | null>; // includes soft-deleted: they still own the email
  findMany(query: RecipientListQuery): Promise<{ items: Recipient[]; total: number }>;
  update(id: string, data: Partial<NewRecipient>): Promise<Recipient | null>;
  softDelete(id: string): Promise<Recipient | null>;
}
```

Two important details:

- `Recipient` is a **plain TypeScript type** from `recipient.types.ts`, not a Mongoose document. The
  Mongo implementation uses `.lean()` and maps `_id` to `id`. If the interface returned Mongoose
  documents, the abstraction would leak and the fake could not honestly implement it.
- The interface is written from the **service's point of view** ("what do I need?"), not from
  Mongoose's point of view ("what can the database do?"). That is the "inversion".

For auth:

```ts
// backend/src/modules/auth/auth.repository.ts
export interface UserRepository {
  findByEmailWithPassword(email: string): Promise<UserWithPasswordHash | null>;
  findById(id: string): Promise<User | null>;
}
```

### After (`step2`)

```ts
// recipient.service.ts (step2)
export class RecipientService {
  constructor(private readonly repo: RecipientRepository) {} // depends on the abstraction

  async list(query: RecipientListQuery): Promise<Paginated<Recipient>> {
    const { items, total } = await this.repo.findMany(query);
    return {
      items,
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    };
  }
}
```

### How it is wired

```ts
// backend/src/modules/recipient/index.ts (step2) — the composition root of this module
const repository = new MongoRecipientRepository();
export const recipientService = new RecipientService(repository);
const controller = new RecipientController(recipientService);
export const recipientRouter = createRecipientRouter(controller);
```

This is manual dependency injection. There is no DI library: you can read the whole object graph in
four lines.

### The tests that prove it

The fake:

```ts
// backend/tests/fakes/InMemoryRecipientRepository.ts
export class InMemoryRecipientRepository implements RecipientRepository {
  private items: Recipient[] = [];

  async findByEmail(email: string): Promise<Recipient | null> {
    return this.items.find((r) => r.email === email) ?? null;
  }
  // ...the other methods work on the array
}
```

`backend/tests/unit/recipient/recipient.service.test.ts` (Step 170):

- `it("creates a recipient with a lowercased email and normalized tags")`
- `it("throws DUPLICATE_EMAIL when the email is already used")`
- `it("throws DUPLICATE_EMAIL even when the existing recipient is soft-deleted")`
- `it("soft deletes a recipient so it no longer appears in the list")`
- `it("throws NOT_FOUND when deleting the same recipient twice")`
- `it("returns correct pagination metadata (page, limit, total, totalPages)")`
- `it("throws NOT_FOUND for an unknown id")`

`backend/tests/unit/auth/auth.service.test.ts` (Step 171) with `InMemoryUserRepository`:

- `it("returns a token and a safe user for valid credentials")`
- `it("throws INVALID_CREDENTIALS for an unknown email")`
- `it("throws INVALID_CREDENTIALS for a wrong password with the same message")`

These run in milliseconds with no database. The integration tests still run against
`mongodb-memory-server` and prove that `MongoRecipientRepository` works for real.

### Benefits

- Fast, focused unit tests for business rules.
- The service does not know or care which database is used.
- You can swap the implementation (a cache, another database, a fake) without touching the service.
- The dependency graph is visible in `index.ts`.

### Trade-offs and when NOT to apply it

- One more file to read and one more name (`RecipientRepository` vs `MongoRecipientRepository`).
- Do not create an interface for everything. In this project `comparePassword` and `signAccessToken`
  stay plain functions in `shared/utils`. They are small, stable and easy to run in tests, so an
  interface would add ceremony without benefit.
- If there is only one implementation and you never test the consumer in isolation, an interface is
  often not worth it. Here it is worth it because the fake is a real second implementation.
- A "leaky" interface (returning Mongoose documents or accepting Mongo filter objects) gives you the
  cost of DIP without the benefit.

### Git commands

```bash
git diff step1 step2
git diff step1 step2 -- backend/src/modules/recipient
git diff step1 step2 -- backend/tests
```

### Interview answer (30–40 seconds)

> "In my Recipient Management System, after the SRP refactor my `RecipientService` still created a
> Mongo repository with `new`, so I couldn't test the duplicate-email rule without a database. I
> applied Dependency Inversion: I defined a `RecipientRepository` interface from the service's point
> of view, renamed the concrete class to `MongoRecipientRepository`, and injected the repository
> through the service constructor. The wiring happens by hand in the module's `index.ts`. Then I wrote
> an `InMemoryRecipientRepository` fake and unit tests for duplicate email, soft delete and pagination
> that run in milliseconds. I did the same for auth with a `UserRepository` interface."

---

## 3. Open/Closed Principle (OCP): `step3a` → `step3b`, and senders in `step5`

**Short definition:** a module should be open for extension and closed for modification. You add new
behavior by adding new code, not by editing code that already works.

### The problem in `step3a`

Files involved at `step3a` (Step 184):

- `backend/src/modules/import/import.service.ts` — contains a `switch` on the file type (Steps 177–178)
- `backend/src/modules/import/import.controller.ts` and `import.routes.ts` — `POST /api/imports/recipients`
- `backend/src/shared/middlewares/upload.ts` — Multer with memory storage and a file-type filter (Step 175)

The service parses CSV with `csv-parse` and Excel with `xlsx` in the same function, then validates and
saves. Step 185 asks: "What do I have to edit to support JSON?" The answer is the service itself, the
same file that already works for CSV and Excel. Every new format risks breaking the old ones, and the
function keeps growing.

### Before (`step3a`)

```ts
// backend/src/modules/import/import.service.ts (step3a — OCP violation on purpose)
async importFile(fileType: string, buffer: Buffer): Promise<ImportSummary> {
  let rawRows: unknown[];
  switch (fileType) {
    case "csv":
      rawRows = parseCsv(buffer.toString("utf8"), { columns: true, skip_empty_lines: true, trim: true });
      break;
    case "xlsx": {
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const firstSheet = workbook.SheetNames[0];
      rawRows = firstSheet ? XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]!) : [];
      break;
    }
    default:
      throw new ApiError(415, "UNSUPPORTED_FILE_TYPE", "Only CSV and Excel files are supported");
  }
  const { valid, errors } = validateRows(rawRows); // Zod per row (Step 179)
  return this.saveValidRows(valid, errors);        // insertMany ordered:false (Step 180)
}
```

### What changed

- **Step 186** — `importers/importer.interface.ts` defines the `Importer` interface and `ImportResult` type.
- **Step 187** — `importers/csv.importer.ts` (`CsvImporter`) and `importers/excel.importer.ts` (`ExcelImporter`).
- **Step 188** — an importer registry `Record<FileType, Importer>` and `import.service.ts` uses it.
- **Step 189** — `importers/json.importer.ts` (`JsonImporter`) is added **without editing
  `import.service.ts`**. Each importer gets unit tests. Tag `step3b`.

### The interfaces

```ts
// backend/src/modules/import/importers/importer.interface.ts
export type FileType = "csv" | "xlsx" | "json";

export interface ImportRowError {
  row: number;
  message: string;
}

export type ImportResult = {
  valid: RecipientInput[];
  errors: ImportRowError[];
};

export interface Importer {
  parse(buffer: Buffer): Promise<ImportResult>;
}
```

### After (`step3b`)

```ts
// import.service.ts (step3b) — no switch, no parser imports
export class ImportService {
  constructor(
    private readonly importers: Record<FileType, Importer>,
    private readonly saveRecipients: (rows: RecipientInput[]) => Promise<SaveOutcome>,
  ) {}

  async importFile(fileType: FileType, buffer: Buffer): Promise<ImportSummary> {
    const result = await this.importers[fileType].parse(buffer);
    const saved = await this.saveRecipients(result.valid);
    const errors = [...result.errors, ...saved.errors];
    return { importedCount: saved.insertedCount, failedCount: errors.length, errors };
  }
}

// importers/json.importer.ts (new file, Step 189)
export class JsonImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    const data: unknown = JSON.parse(buffer.toString("utf8"));
    if (!Array.isArray(data)) throw new ApiError(400, "VALIDATION_ERROR", "JSON file must contain an array");
    return validateRows(data, { firstRowNumber: 1 });
  }
}
```

Because `FileType` is a union and the registry is a `Record<FileType, Importer>`, TypeScript forces you
to register an importer for every file type. If you add `"json"` to the union and forget the
registry entry, the build fails.

### How it is wired

```ts
// backend/src/modules/import/index.ts (step3b)
const importers: Record<FileType, Importer> = {
  csv: new CsvImporter(),
  xlsx: new ExcelImporter(),
  json: new JsonImporter(), // the only "edit" needed to support JSON, besides the new file
};
const service = new ImportService(importers, recipientService.bulkCreate);
```

Be honest about this in interviews: adding JSON still touched three small places — the `FileType`
union, the registry in `index.ts`, and the allowed types in `upload.ts`. What stayed **closed** is the
import logic in `import.service.ts`, which is the part with the risky rules (counting, merging row
errors, saving).

### OCP again in `step5`: message senders

Phase 25 (Steps 195–198) uses the same idea for channels, so you see the pattern twice:

- `backend/src/modules/channel/senders/sender.interface.ts` — `Channel`, `SendResult`, `MessageSender` (Step 195)
- `senders/email.sender.ts` — `EmailSender` mock (Step 196)
- `senders/sms.sender.ts` — `SmsSender` mock (Step 197)
- `channel.service.ts` — picks a sender from a registry (Step 198)

```ts
// senders/sender.interface.ts
export type Channel = "email" | "sms";

export type SendResult =
  | { status: "sent"; messageId: string }
  | { status: "failed"; error: string };

export interface MessageSender {
  readonly channel: Channel;
  send(to: Recipient, message: string): Promise<SendResult>;
}

// channel.service.ts
const sender = this.senders[channel]; // Record<Channel, MessageSender>
const result = await sender.send(recipient, message);
```

Adding WhatsApp later (see `PRACTICE_TASKS.md`, Task 1) means one new class and one registry entry.
`channel.service.ts` does not change.

### The tests that prove it

- `backend/tests/unit/import/csv.importer.test.ts`, `excel.importer.test.ts`, `json.importer.test.ts`
  (Step 189): `it("returns valid rows for a correct file")`, `it("reports a row error for an invalid email")`,
  `it("reports duplicate emails inside the same file")`.
- `backend/tests/unit/import/import.service.test.ts`: uses a tiny fake importer object
  (`{ parse: async () => ({ valid: [...], errors: [...] }) }`) to prove the service only talks to the
  interface: `it("merges parser row errors and save errors")`, `it("counts imported and failed rows")`.
- `backend/tests/unit/channel/channel.service.test.ts` (Step 202) with `backend/tests/fakes/FakeSender.ts`:
  `it("uses the sender registered for the requested channel")`.
- Integration tests with fixtures in `backend/tests/fixtures/` (CSV, XLSX, JSON) from Steps 184 and 189.

### Benefits

- New formats and channels are new files. Old, tested code is not touched.
- Each importer and sender is small and tested on its own.
- The service is easier to read: it describes the workflow, not the parsing details.
- The `Record<FileType, Importer>` gives compile-time safety that every type has a handler.

### Trade-offs and when NOT to apply it

- More files and an extra indirection to follow when debugging.
- A `switch` with two stable cases is perfectly fine. Apply OCP when you **see** the variation growing
  or when it is a known extension point (formats, channels, payment methods).
- Do not build a plugin system "just in case". Here the registry is a plain object, not a dynamic loader.
- You cannot be closed against every change. Choose which axis of change to protect (here: "new file
  format" and "new channel").

### Git commands

```bash
git diff step3a step3b
git diff step3a step3b -- backend/src/modules/import/import.service.ts
git diff step2 step5 -- backend/src/modules/channel
```

Note: the channel module does not exist at `step2`, so the last command shows the whole module as new
code. That is useful to read the final shape of the senders in one go.

### Interview answer (30–40 seconds)

> "In my Recipient Management System, bulk import first had a `switch` on the file type inside
> `import.service.ts`, and I tagged that `step3a`. Supporting a new format meant editing the service
> that already worked for CSV and Excel. I applied the Open/Closed Principle: I defined an `Importer`
> interface with `parse(buffer): Promise<ImportResult>`, created one class per format, and put them in a
> `Record<FileType, Importer>` registry wired in `index.ts`. Then I added a `JsonImporter` without
> touching the service and tagged `step3b`. I used the same pattern for the email and SMS senders, so a
> new channel is just a new class."

---

## 4. Liskov Substitution Principle (LSP): `step4a` → `step4b`, plus senders

**Short definition:** if code works with a base type (here: an interface), it must keep working with
any implementation of it. An implementation must honor the **behavior** the caller relies on, not only
the method names and types.

### Shape versus behavior: why TypeScript is not enough

TypeScript checks the **shape** of an object: method names, parameter types, return types. It does
not check **behavior**:

- whether a method throws or returns
- which exceptions it throws, and when
- side effects (does it save something? log something? mutate the input?)
- the meaning of the values (is `row` 0-based or 1-based? does every row end up somewhere?)

And with a cast like `as unknown as ImportResult`, you can even lie about the shape, and the compiler
believes you. So "it compiles" does not mean "it can be substituted". LSP is about the contract the
caller depends on, and that contract must be written down (TSDoc) and checked (contract tests).

### The problem in `step4a`

Files involved at `step4a` (Step 191):

- `backend/src/modules/import/importers/excel.importer.ts` — the deliberately bad `ExcelImporter`
- `backend/src/modules/import/import.service.ts` — unchanged since `step3b`, and now it breaks
- `backend/src/modules/import/importers/importer.interface.ts` — the interface has no written contract yet

The bad importer does two things wrong:

1. It **throws** on the first bad row instead of reporting a row error. One typo in row 57 makes the
   whole upload fail with 500, and the 56 good rows are not saved.
2. It returns a **different shape** (`{ recipients, problems }`) and hides it behind a cast. The service
   reads `result.valid` and gets `undefined`, so it crashes with
   "Cannot read properties of undefined (reading 'length')".

It also uses 0-based row numbers, so the UI says "row 0" for a row the user sees as row 2.

### Before (`step4a`)

```ts
// importers/excel.importer.ts (step4a — LSP violation on purpose)
export class ExcelImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    const rows = readFirstSheet(buffer);
    const recipients: RecipientInput[] = [];
    rows.forEach((row, index) => {
      const parsed = recipientRowSchema.safeParse(row);
      if (!parsed.success) throw new Error(`Bad row ${index}`); // breaks the "never throw for a row" rule
      recipients.push(parsed.data);
    });
    return { recipients, problems: [] } as unknown as ImportResult; // lies to the compiler
  }
}
```

It compiles. `implements Importer` is satisfied. The CSV and JSON importers work. Only Excel uploads
break, at runtime.

### What changed

- **Step 190** — concept: shape vs behavior, and why TypeScript cannot catch it.
- **Step 191** — create the bad `ExcelImporter`, show the failure, tag `step4a`.
- **Step 192** — write the contract down as TSDoc on the interface, and create a shared contract test suite.
- **Step 193** — fix every importer, run the contract suite against all of them, tag `step4b`.

### The contract (TSDoc on the interface)

```ts
// importers/importer.interface.ts (step4b)
/**
 * Contract every Importer must honor:
 * 1. Never throws because of a bad row. Row problems go into `errors`.
 * 2. Every data row ends up in exactly one place: `valid` or `errors`.
 * 3. `row` is the row number the user sees in the file (header is row 1, first data row is row 2;
 *    for JSON, the first array item is row 1).
 * 4. An empty file resolves with `{ valid: [], errors: [] }`.
 * 5. Rejects only when the whole file cannot be read, with ApiError(400, "VALIDATION_ERROR", ...).
 * 6. Has no side effects: it does not save, and it does not mutate the buffer.
 */
export interface Importer {
  parse(buffer: Buffer): Promise<ImportResult>;
}
```

### After (`step4b`)

```ts
// importers/excel.importer.ts (step4b)
export class ExcelImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    const rows = readFirstSheet(buffer); // throws ApiError(400) only if the workbook is unreadable
    return validateRows(rows, { firstRowNumber: 2 }); // same helper and shape as the other importers
  }
}
```

No cast. The shared `validateRows` helper returns a real `ImportResult`, so the shape is checked by the
compiler, and the behavior is checked by the contract tests.

### The contract test suite

```ts
// backend/tests/unit/import/importer.contract.ts (shared suite, Step 192)
export function describeImporterContract(name: string, importer: Importer, files: ContractFixtures): void {
  describe(`${name} honors the Importer contract`, () => {
    it("does not throw when a row is invalid", async () => {
      await expect(importer.parse(files.mixed)).resolves.toBeDefined();
    });
    it("puts every data row in valid or errors", async () => {
      const result = await importer.parse(files.mixed);
      expect(result.valid.length + result.errors.length).toBe(files.mixedRowCount);
    });
    it("uses the row numbers the user sees", async () => {
      const result = await importer.parse(files.mixed);
      expect(result.errors[0]?.row).toBe(files.firstBadRowNumber);
    });
    it("returns an empty result for an empty file", async () => {
      await expect(importer.parse(files.empty)).resolves.toEqual({ valid: [], errors: [] });
    });
  });
}
```

It is called once per importer (`describeImporterContract("CsvImporter", new CsvImporter(), csvFixtures)`,
and the same for `ExcelImporter` and `JsonImporter`). At `step4a` the Excel run is red. At `step4b`
all three are green. The fixture files live in `backend/tests/fixtures/`.

### LSP for senders (`step5`)

The same rule applies to `MessageSender` (Steps 196–197). The contract:

- `send` never throws for bad recipient data. An email sender with no email, or an SMS sender with no
  phone, returns `{ status: "failed", error: "Recipient has no phone number" }`.
- `sent` always comes with a `messageId` (the mocks use `crypto.randomUUID()`).
- A sender only sends on its own `channel`.

```ts
// senders/sms.sender.ts (Step 197)
export class SmsSender implements MessageSender {
  readonly channel = "sms" as const;

  async send(to: Recipient, message: string): Promise<SendResult> {
    if (!to.phone) return { status: "failed", error: "Recipient has no phone number" };
    console.log(`[SMS mock] to ${to.phone}: ${message}`);
    return { status: "sent", messageId: crypto.randomUUID() };
  }
}
```

Why this matters: `channel.service.ts` loops over many recipients. If one sender threw, the loop would
stop and no delivery log would be written for the other recipients. Because every sender honors the
contract, the service can treat all of them the same way and log every attempt (Step 204).

The discriminated union `SendResult` helps: TypeScript forces you to check `status` before you read
`messageId` or `error`.

### The tests that prove it

- the contract suite above, run against `CsvImporter`, `ExcelImporter` and `JsonImporter` (Step 193)
- `backend/tests/unit/channel/email.sender.test.ts` and `sms.sender.test.ts` (Step 202):
  `it("returns failed instead of throwing when the phone is missing")`,
  `it("returns sent with a messageId for a valid recipient")`
- `backend/tests/unit/channel/channel.service.test.ts` with `FakeSender`:
  `it("keeps sending to other recipients when one fails")`, `it("saves a delivery log for every attempt")`
- the import integration test with a mixed Excel fixture: `it("imports the good rows and reports the bad rows")`

### Benefits

- The service code has no special cases per implementation ("if excel then try/catch").
- Bad rows become helpful messages ("row 7: invalid email"), not a 500.
- The contract is documented once and tested once for all implementations.
- New implementations (XML, WhatsApp) get a ready-made test suite.

### Trade-offs and when NOT to apply it

- Writing a contract and a shared suite takes time. It pays off when there are several
  implementations of the same interface.
- Do not stretch an interface to fit something that behaves differently. If a new thing truly cannot
  honor the contract (for example a streaming importer that must save as it reads), give it a
  different interface instead of breaking LSP.
- LSP does not forbid all exceptions. The contract says *which* failures throw (unreadable file) and
  which are returned as data (bad rows). Be explicit.

### Git commands

```bash
git diff step4a step4b
git diff step4a step4b -- backend/src/modules/import/importers/excel.importer.ts
git diff step3b step4a
```

The last command shows exactly how the bad importer was introduced.

### Interview answer (30–40 seconds)

> "In my Recipient Management System I had an `Importer` interface for CSV, Excel and JSON. To learn
> Liskov Substitution, I wrote a bad `ExcelImporter` that threw on the first bad row and returned a
> different shape hidden behind a type cast. It compiled, but the import service crashed at runtime.
> That showed me TypeScript checks shape, not behavior. I fixed it by writing the contract as TSDoc
> — never throw for a row, every row ends up in `valid` or `errors`, row numbers match the file — and
> by running one shared contract test suite against every importer. My email and SMS senders follow
> the same idea: they return a failed result instead of throwing."

---

## 5. Interface Segregation Principle (ISP): `step6a` → `step6b`

**Short definition:** a consumer should not be forced to depend on methods it does not use. Prefer
small, role-based interfaces owned by the consumer.

### The problem in `step6a`

Files involved at `step6a` (Step 219):

- `backend/src/modules/channel/channel.service.ts` — enforces consent before sending (status `skipped`)
- the `IRecipientService` interface exported by the recipient module — more than 10 methods
- `backend/src/modules/consent/consent.repository.ts` and `consent.model.ts` (Step 216)
- `backend/src/shared/middlewares/roleCheck.ts` — `requireRole('admin')` trusts the role inside the JWT (Step 210)
- `backend/tests/unit/channel/channel.service.test.ts` — needs a giant fake

In Step 219 the channel service needs one thing: "is this recipient opted in for this channel?" But it
receives the whole recipient service interface:

```ts
// step6a — fat interface (ISP violation on purpose)
export interface IRecipientService {
  create(input: CreateRecipientInput): Promise<Recipient>;
  update(id: string, input: UpdateRecipientInput): Promise<Recipient>;
  softDelete(id: string): Promise<void>;
  getById(id: string): Promise<Recipient>;
  list(query: RecipientListQuery): Promise<Paginated<Recipient>>;
  listTags(): Promise<string[]>;
  findManyByIds(ids: string[]): Promise<Recipient[]>;
  bulkCreate(rows: RecipientInput[]): Promise<SaveOutcome>;
  getConsents(id: string): Promise<ConsentMap>;
  setConsent(id: string, channel: Channel, optedIn: boolean): Promise<void>;
  isOptedIn(id: string, channel: Channel): Promise<boolean>;
  countActive(): Promise<number>;
}
```

Step 220 lists the pain:

- The unit test fake must implement **12 methods**, 10 of them as `throw new Error("not used")`.
- Any change to any of those 12 methods can break the channel module, even if it never calls them.
- Reading the constructor does not tell you what the channel service really needs.
- The role check has the opposite problem: it reads the role from the token, so if an admin is demoted
  to viewer, they keep admin access until the token expires (decision 5 in the master plan).

### Before (`step6a`)

```ts
// channel.service.ts (step6a)
export class ChannelService {
  constructor(
    private readonly recipients: IRecipientService, // 12 methods, uses 2
    private readonly senders: Record<Channel, MessageSender>,
    private readonly deliveries: DeliveryRepository,
  ) {}

  private async sendOne(recipient: Recipient, channel: Channel, message: string): Promise<SendResult | Skipped> {
    if (!(await this.recipients.isOptedIn(recipient.id, channel))) {
      return { status: "skipped", error: "Recipient opted out of this channel" };
    }
    return this.senders[channel].send(recipient, message);
  }
}
```

```ts
// tests (step6a) — the giant fake
const fakeRecipientService: IRecipientService = {
  create: () => { throw new Error("not used"); },
  update: () => { throw new Error("not used"); },
  // ...eight more "not used" methods...
  findManyByIds: async () => [alice, bob],
  isOptedIn: async (id) => id !== bob.id,
};
```

### What changed

- **Step 220** — concept: fat interface → giant fakes and unnecessary coupling.
- **Step 221** — split into `ConsentChecker` and `RoleReader`, refactor `channel.service.ts`,
  `requireRole` and the tests, tag `step6b`.

### The interfaces

```ts
// backend/src/modules/consent/consent.checker.ts
export interface ConsentChecker {
  isOptedIn(recipientId: string, channel: Channel): Promise<boolean>;
}

export class MongoConsentChecker implements ConsentChecker {
  constructor(private readonly consents: ConsentRepository) {}

  async isOptedIn(recipientId: string, channel: Channel): Promise<boolean> {
    const record = await this.consents.find(recipientId, channel);
    return record?.optedIn ?? true; // opt-out model: no record means opted in
  }
}

// backend/src/shared/middlewares/roleCheck.ts
export interface RoleReader {
  getUserRole(userId: string): Promise<Role | null>;
}
```

The brief writes `getUserRole(id): Promise<Role>`. Returning `Role | null` is a small, honest choice:
the user may have been deleted after the token was issued, and the middleware must handle that with 401.

### After (`step6b`)

```ts
// channel.service.ts (step6b)
export class ChannelService {
  constructor(
    private readonly recipients: Pick<IRecipientService, "findManyByIds">, // only what it uses
    private readonly consent: ConsentChecker,                               // one method
    private readonly senders: Record<Channel, MessageSender>,
    private readonly deliveries: DeliveryRepository,
  ) {}
}

// roleCheck.ts (step6b) — role is read fresh from the database
export function requireRole(roleReader: RoleReader, ...allowed: Role[]): RequestHandler {
  return asyncHandler(async (req, _res, next) => {
    if (!req.user) throw new ApiError(401, "UNAUTHORIZED", "Not authenticated");
    const role = await roleReader.getUserRole(req.user.id);
    if (!role) throw new ApiError(401, "UNAUTHORIZED", "User no longer exists");
    if (!allowed.includes(role)) throw new ApiError(403, "FORBIDDEN", "You do not have permission");
    next();
  });
}
```

`Pick<IRecipientService, "findManyByIds">` is the lightest way to narrow a dependency without creating
a new file. `ConsentChecker` gets its own named interface because it is a real concept in the domain
and has its own implementation.

### How it is wired

```ts
// backend/src/modules/consent/index.ts
export const consentChecker: ConsentChecker = new MongoConsentChecker(new MongoConsentRepository());

// backend/src/modules/channel/index.ts
const service = new ChannelService(recipientService, consentChecker, senders, deliveryRepository);

// backend/src/modules/auth/index.ts — MongoUserRepository also implements RoleReader
export const roleReader: RoleReader = userRepository;
export const requireAdmin = requireRole(roleReader, "admin");
```

One class (`MongoUserRepository`) can implement two small interfaces (`UserRepository` and
`RoleReader`). Each consumer sees only the part it needs. That is ISP in one sentence.

### The tests that prove it

The new fake is tiny:

```ts
// backend/tests/fakes/FakeConsentChecker.ts
export class FakeConsentChecker implements ConsentChecker {
  constructor(private readonly optedOut: ReadonlySet<string> = new Set()) {}

  async isOptedIn(recipientId: string, channel: Channel): Promise<boolean> {
    return !this.optedOut.has(`${recipientId}:${channel}`);
  }
}
```

Compare: 12 methods in the `step6a` fake versus 1 method now.

- `backend/tests/unit/channel/channel.service.test.ts`:
  `it("skips recipients who opted out and logs status skipped")`,
  `it("sends to recipients with no consent record (opt-out model)")`,
  `it("sends email but skips sms for a recipient who unsubscribed from sms only")`
- `backend/tests/unit/shared/roleCheck.test.ts` with an inline reader
  (`const reader: RoleReader = { getUserRole: async () => "viewer" }`):
  `it("returns 403 when the stored role is viewer")`,
  `it("returns 401 when the user no longer exists")`,
  `it("calls next for an admin")`
- integration tests for consent and roles in Step 225

### Benefits

- Small fakes, so tests are short and clearly show what matters.
- Less coupling: changes to recipient CRUD cannot break the channel module.
- Constructors document real needs.
- Role changes take effect immediately, because the role is read fresh.

### Trade-offs and when NOT to apply it

- More small interfaces to name and find. Do not split an interface whose consumers all use most of it.
- Reading the role from the database costs one query per protected write request. For this app that
  is cheap and worth it. A very high-traffic API might cache it briefly.
- Do not split preemptively. Split when a consumer clearly uses a small part of a big interface, or
  when fakes become painful.

### Git commands

```bash
git diff step6a step6b
git diff step6a step6b -- backend/src/modules/channel/channel.service.ts
git diff step6a step6b -- backend/tests
```

### Interview answer (30–40 seconds)

> "In my Recipient Management System the channel service had to check consent before sending. At
> first I injected the whole `IRecipientService` with twelve methods, tagged `step6a`, and my unit
> test fake had to stub all twelve even though only two were used. I applied Interface Segregation: I
> created a one-method `ConsentChecker` interface and a `RoleReader` interface for the role middleware.
> Now the fake consent checker is five lines, the channel module is not coupled to recipient CRUD, and
> `requireRole` reads the role fresh from the database, so a demoted admin loses access immediately."

---

## 6. `step7`: no new principle

`step7` (Step 237) is the final integration: extended seed data (Step 229), the optional transaction
around bulk import (Step 230), security hardening (Step 231), indexes (Step 232), frontend
optimization (Step 233), production logging and builds (Steps 234–235), and the README (Step 236).

Notice how the earlier SOLID work pays off here. For example, the transaction in Step 230 is added in
the save step of the import flow, and none of the importers change. The seed script reuses the same
repositories and hashing helpers instead of writing raw database code.

```bash
git diff step6b step7 --stat
```

---

## 7. Frontend SOLID

SOLID is not only for classes. In React, the "units" are components, hooks and modules. The ideas are
the same: one reason to change, depend on abstractions, extend without editing, honor contracts, and
take only what you need.

### Step 22 — LSP: a `Button` that can replace `<button>`

**Problem.** A custom button that only accepts `label` and `onClick` cannot replace a native
`<button>`. It ignores `type="submit"`, `disabled` and `aria-*`, so a form that switches to it silently
stops submitting, and a "disabled" button still fires clicks.

**Before (counter-example):**

```tsx
interface BadButtonProps {
  label: string;
  onClick: () => void;
}

export function BadButton({ label, onClick }: BadButtonProps) {
  return (
    <button type="button" onClick={onClick}>
      {label}
    </button>
  ); // type, disabled and aria-* are silently dropped
}
```

**After (`frontend/src/components/ui/Button.tsx`):**

```tsx
type ButtonVariant = "primary" | "secondary" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = "primary", type = "button", className = "", ...rest }: ButtonProps) {
  return <button type={type} className={`${variantClasses[variant]} ${className}`} {...rest} />;
}
```

Every native prop is forwarded, so `Button` can be used anywhere a `<button>` is expected.

**Tests (`Button.test.tsx`):** `it("submits the form when type is submit")`,
`it("does not call onClick when disabled")`, `it("forwards aria-label")`.

**Interview answer:**

> "In my Recipient Management System, my `Button` component extends `ButtonHTMLAttributes` and
> forwards every native prop. That is Liskov Substitution on the frontend: anywhere I could use a
> `<button>`, I can use my `Button`, with `type="submit"`, `disabled` and aria attributes still working.
> A button that only takes `label` and `onClick` looks similar but breaks forms, so it is not a safe substitute."

### Step 32 — SRP: `useLoginForm` + `LoginForm` + `LoginPage`

**Problem.** After Steps 18–31, `LoginPage.tsx` holds the form state, the Zod schema wiring, the
submit logic, the error and loading states and all the markup. A visual change and a logic change
both touch the same file, and testing the logic means rendering the whole page.

**Before:**

```tsx
// pages/LoginPage.tsx (before Step 32)
export function LoginPage() {
  const { register, handleSubmit, formState } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const [serverError, setServerError] = useState<string | null>(null);
  const onSubmit = async (values: LoginInput): Promise<void> => {
    try { await mockLogin(values); } catch (err: unknown) { setServerError(getMessage(err)); }
  };
  return <AuthLayout>{/* 60 lines of form markup */}</AuthLayout>;
}
```

**After:**

```tsx
// hooks/useLoginForm.ts — logic only
export function useLoginForm(submit: (values: LoginInput) => Promise<void>) {
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });
  const [serverError, setServerError] = useState<string | null>(null);
  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    try { await submit(values); } catch (err: unknown) { setServerError(getMessage(err)); }
  });
  return { register: form.register, errors: form.formState.errors, isSubmitting: form.formState.isSubmitting, serverError, onSubmit };
}

// components/auth/LoginForm.tsx — presentation only
// pages/LoginPage.tsx — composition: <AuthLayout><LoginForm onLogin={mockLogin} /></AuthLayout>
```

**Tests:** the Step 31 tests keep passing after being pointed at `LoginForm`, which proves behavior
did not change.

**Interview answer:**

> "In my Recipient Management System my login page first did everything: form state, validation,
> submit and markup. I split it by responsibility: a `useLoginForm` hook owns the logic, a `LoginForm`
> component only renders, and `LoginPage` just composes the layout and the form. When I later swapped the
> mock login for the real API, only the function passed into the hook changed."

### Step 83 — DIP: depend on `useAuth()`, not on `localStorage` or axios

**Problem.** After Phase 7 and the first half of Phase 8, some components read
`localStorage.getItem("rms_token")` or call the API directly to find the user. They depend on storage
details. Changing the storage (for example to an httpOnly cookie, discussed in Step 231) would mean
editing every component.

**Before:**

```tsx
// components/layout/Header.tsx (before Step 83)
const token = localStorage.getItem("rms_token");
const isLoggedIn = token !== null;
const handleLogout = (): void => {
  localStorage.removeItem("rms_token");
  window.location.href = "/login";
};
```

**After:**

```tsx
// components/layout/Header.tsx (after Step 83)
const { user, logout } = useAuth(); // the abstraction; AuthProvider owns storage details
```

`context/AuthContext.tsx` is the only place that knows about `rms_token`. `hooks/useAuth.ts` throws if
used outside the provider.

**Tests:** components are rendered inside a test `AuthContext.Provider` with a fake value, so no real
storage or HTTP is needed: `it("shows the user name and calls logout on click")`.

**Interview answer:**

> "In my Recipient Management System I made every component depend on a `useAuth()` hook instead of
> reading `localStorage` or calling axios. `AuthProvider` is the only place that knows the token is
> stored under `rms_token`. That is Dependency Inversion on the frontend: components depend on an
> abstraction, and if I move the token to a cookie later, only the provider changes."

### Step 100 — OCP: `FormField` wraps any input

**Problem.** `TextInput` (Step 19) has its own label and error markup. `TagInput` (Step 96) and the
phone field need the same label/error/hint layout. Copying it means three versions to keep in sync,
and every new input type means editing an existing component to add label logic.

**Before:**

```tsx
// each input renders its own label and error markup
<label htmlFor="tags">Tags</label>
<TagInput id="tags" value={tags} onChange={setTags} />
{errors.tags && <p className="text-sm text-red-600">{errors.tags.message}</p>}
```

**After (`frontend/src/components/ui/FormField.tsx`):**

```tsx
interface FieldControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby"?: string;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: (control: FieldControlProps) => ReactNode;
}

// usage — any input type plugs in without editing FormField
<FormField id="tags" label="Tags" error={errors.tags?.message} hint="Press Enter to add">
  {(control) => <TagInput {...control} value={tags} onChange={setTags} />}
</FormField>
```

**Tests (`FormField.test.tsx`):** `it("links the error to the input with aria-describedby")`,
`it("renders the hint when there is no error")`.

**Interview answer:**

> "In my Recipient Management System I built a `FormField` component that renders the label, hint and
> error and passes the accessibility props to whatever input I put inside it. That is Open/Closed: when I
> added the tag input and the phone input, I did not edit `FormField` or `TextInput`. New field types
> are just new children."

### Step 114 — OCP: `Table<T>` driven by columns

**Problem.** A recipient table with hard-coded `<td>{recipient.name}</td>` cells must be edited for
every new column, and it cannot be reused for delivery logs (Step 206).

**Before:**

```tsx
{recipients.map((r) => (
  <tr key={r.id}>
    <td>{r.name}</td>
    <td>{r.email}</td>
    <td>{r.tags.join(", ")}</td>
  </tr>
))}
```

**After (`frontend/src/components/ui/Table.tsx`):**

```tsx
export interface Column<T> {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
}

// RecipientListPage.tsx — adding a column is a new config entry, Table is untouched
const columns: Column<Recipient>[] = [
  { key: "name", header: "Name", render: (r) => r.name },
  { key: "tags", header: "Tags", render: (r) => r.tags.map((t) => <Badge key={t}>{t}</Badge>) },
];
```

**Tests (`Table.test.tsx`):** `it("renders one header per column")`,
`it("calls render for each cell")`, `it("uses getRowKey for row keys")`.

**Interview answer:**

> "In my Recipient Management System my `Table<T>` component is generic and driven by a columns
> config with render functions. The recipient list and the delivery logs page both use it. Adding a
> column, like a status badge, is a new entry in the config, not an edit to `Table`. That is the
> Open/Closed Principle, and the generic `T` keeps each render function type-safe."

### Step 172 — DIP review: HTTP lives behind `api/*.api.ts`

**Problem.** If a page or hook imports axios and builds URLs itself, it depends on HTTP details: the
base URL, the response envelope `{ success, data }`, error shapes. Tests must mock axios internals.

**Before:**

```tsx
// a component that knows too much
const response = await axios.get(`${import.meta.env.VITE_API_URL}/recipients`, { params });
setData(response.data.data);
```

**After:**

```ts
// api/recipients.api.ts — the only place that knows URLs and the envelope
export async function listRecipients(params: RecipientListParams, signal?: AbortSignal): Promise<Paginated<Recipient>> {
  const response = await client.get<ApiSuccess<Paginated<Recipient>>>("/recipients", { params, signal });
  return response.data.data;
}

// hooks/useRecipients.ts — depends on a typed function, not on axios
const page = await listRecipients(params, controller.signal);
```

Rule checked in Step 172: no file under `components/`, `pages/` or `hooks/` imports axios. Only
`api/client.ts` and `api/*.api.ts` do.

**Tests:** `vi.mock("../api/recipients.api")` in `useRecipients.test.ts` and
`RecipientListPage.test.tsx`: `it("shows the recipients returned by the API")`,
`it("shows an error message when the API fails")`.

**Interview answer:**

> "In my Recipient Management System no component imports axios. All HTTP lives in `api/client.ts` and
> one typed module per feature, like `recipients.api.ts`, which unwraps the response envelope. Hooks and
> pages depend on those typed functions. In tests I just `vi.mock` the API module, so I test UI
> behavior without touching HTTP. It is the frontend version of the repository pattern."

### Step 212 — ISP: narrow props and `usePermissions().can(action)`

**Problem.** Passing the whole `User` or auth context into every row and button means each component
depends on the full auth shape and repeats role logic (`user.role === "admin"`) everywhere. When a role
is added, many components must change.

**Before:**

```tsx
<RecipientRow recipient={recipient} auth={auth} />

// inside RecipientRow
{auth.user?.role === "admin" && <Button onClick={onEdit}>Edit</Button>}
```

**After:**

```tsx
// hooks/usePermissions.ts
type Action = "recipient:create" | "recipient:update" | "recipient:delete" | "import:run" | "message:send" | "consent:update";

export function usePermissions(): { can: (action: Action) => boolean } {
  const { user } = useAuth();
  return { can: (action) => user?.role === "admin" || !isWriteAction(action) };
}

// RecipientListPage.tsx
const { can } = usePermissions();
<RecipientRow recipient={recipient} canEdit={can("recipient:update")} />
```

`RecipientRow` now needs only a `boolean`. It is easy to test and does not know that roles exist.
`routes/RequireRole.tsx` protects whole pages like `/import`.

**Tests:** `it("hides the edit button when canEdit is false")`,
`it("usePermissions allows viewer to read but not delete")`.

**Interview answer:**

> "In my Recipient Management System, components don't receive the whole user object. A
> `usePermissions` hook exposes only `can(action)`, and rows get narrow props like `canEdit: boolean`.
> That is Interface Segregation in React: each component depends only on what it uses. If I add a
> manager role, I change the permission rules in one hook, not in every component. And the backend still
> enforces roles with `requireRole`, because hiding a button is not security."

---

## 8. SOLID cheat sheet

- **SRP** — one reason to change per unit. Project: the fat recipient controller (`step0`) split into
  validation, controller, service and repository (`step1`); frontend `useLoginForm` + `LoginForm` (Step 32).
- **OCP** — extend by adding code, not by editing working code. Project: `Importer` registry with
  `JsonImporter` added without editing `import.service.ts` (`step3a` → `step3b`); senders registry
  (`step5`); `FormField` (Step 100) and `Table<T>` columns (Step 114).
- **LSP** — every implementation must honor the caller's behavioral contract, not just the types.
  Project: all importers return `ImportResult` and never throw for a bad row (`step4a` → `step4b`);
  senders return `{ status: "failed" }` instead of throwing; `Button` forwards native props (Step 22).
- **ISP** — depend only on what you use. Project: `ConsentChecker` and `RoleReader` replace the fat
  `IRecipientService` (`step6a` → `step6b`); `usePermissions().can()` and `canEdit` props (Step 212).
- **DIP** — business code depends on abstractions it owns; details are injected. Project:
  `RecipientService` gets a `RecipientRepository` through its constructor, tested with
  `InMemoryRecipientRepository` (`step1` → `step2`); frontend `useAuth()` (Step 83) and `api/*.api.ts` (Step 172).

Commands to remember:

```bash
git tag -l "step*"
git log --oneline --decorate
git diff step0 step1
git diff step1 step2
git diff step3a step3b
git diff step4a step4b
git diff step2 step5 -- backend/src/modules/channel
git diff step6a step6b
```

---

## 9. Common misunderstandings

- **"SRP means a class should do only one thing."** Not exactly. It means one *reason to change*.
  `RecipientService` has several methods (create, list, update, soft delete), but they all change for
  the same reason: recipient business rules.
- **"SRP means more files is always better."** No. The health check stays one small handler. Split
  when responsibilities really mix, as they did in the `step0` controller.
- **"DIP is the same as dependency injection."** Related but different. Dependency injection is the
  technique (passing the repository into the constructor). DIP is the design rule (the service depends
  on an abstraction it owns, not on Mongoose). You can inject a concrete class and still violate DIP.
- **"DIP means every class needs an interface."** No. `hashPassword` and `signAccessToken` are plain
  functions in this project, and that is fine.
- **"DIP requires a DI container."** No. This project wires everything by hand in each module's
  `index.ts`. That is easier to explain and debug.
- **"OCP means you never edit any file."** No. Adding `JsonImporter` still touched the `FileType` union,
  the registry in `index.ts` and the upload filter. OCP protects the core logic, not every line.
- **"OCP means replacing every `if` with a class."** No. A two-case `if` that never grows is fine. Use
  OCP for known extension points.
- **"If it implements the interface, LSP is satisfied."** No. The `step4a` `ExcelImporter`
  implemented `Importer` and still broke the service. TypeScript checks shape, not behavior, and a cast
  can even fake the shape.
- **"LSP is only about inheritance."** In this project there is almost no class inheritance. LSP
  applies to any implementation of an interface, and even to React components (`Button`).
- **"LSP means an implementation can never throw."** No. The contract decides what throws. Importers
  may reject an unreadable file, but must not throw for a bad row.
- **"ISP means one method per interface."** No. `RecipientRepository` has six methods and that is fine,
  because its only consumer (`RecipientService`) uses all of them. ISP is about the consumer's needs.
- **"Hiding a button is authorization."** No. Step 212 improves the UI, but security is the backend's
  `requireRole` middleware (Steps 210–211, improved in Step 221).
- **"SOLID makes code complex."** Applied too early, yes. That is why this project shows the problem
  first (`step0`, `step3a`, `step4a`, `step6a`) and only then adds the abstraction.
