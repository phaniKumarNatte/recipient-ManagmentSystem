# TypeScript Notes: Recipient Management System

This document explains the TypeScript ideas used in this project. Every topic follows the same pattern:

- **What it is** — a plain-English definition
- **Why it matters here** — the problem it solves in this project
- **Example from this project** — with the file path and the step where it first appears
- **Common mistakes**
- **Interview answer** — a short, first-person answer you can say out loud

All snippets are short illustrations, not full implementations. They follow the project rules: strict mode, no `any`, `unknown` plus narrowing.

Related documents: `docs/DEVELOPMENT_ROADMAP.md` (steps), `docs/PROJECT_ARCHITECTURE.md` (where files live), `docs/SOLID_NOTES.md` (interfaces in SOLID refactors), `docs/TESTING_GUIDE.md` (typing tests and fakes).

Topics:

1. Strict mode and the key compiler flags
2. Interfaces vs type aliases
3. Union and literal types
4. Generics
5. Zod and `z.infer`
6. Express declaration merging for `req.user`
7. `unknown` vs `any`
8. Type narrowing and type guards
9. Discriminated unions
10. Dependency injection through interfaces
11. Structural typing and why it does not guarantee LSP
12. Type-safe API responses on the frontend
13. React typing
14. `ImportMetaEnv` typing for Vite env
15. Utility types used in the project

---

## 1. Strict mode and the key compiler flags

### What it is

`"strict": true` in `tsconfig.json` turns on a family of checks that make TypeScript much stricter. The most important ones:

- `strictNullChecks` — `null` and `undefined` are not allowed unless the type says so. `string` no longer secretly means "string or null".
- `noImplicitAny` — if TypeScript cannot infer a type, you must write one. No silent `any`.
- `strictFunctionTypes` — function parameters are checked more safely.
- `useUnknownInCatchVariables` — the variable in `catch (error)` is `unknown`, not `any`.
- `strictPropertyInitialization` — class fields must be set in the constructor.

Extra flags this project enables on top of `strict`:

- `noUncheckedIndexedAccess` — `array[0]` has type `T | undefined`, because the index might not exist. Same for `record[key]`.
- `noUnusedLocals` and `noUnusedParameters` — catch dead code.
- `noFallthroughCasesInSwitch` — a `case` without `break` or `return` is an error.
- `noImplicitReturns` — every code path of a function that returns a value must return.

### Why it matters here

Most bugs in a MERN app come from "I thought this was defined": a missing `req.user`, a `findOne` that returned `null`, a CSV row with a missing column, a query parameter that was not sent. Strict mode turns those into compile errors instead of production errors.

### Example from this project

- Frontend: Step 10 verifies `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals` and adds the `typecheck` script (`tsc --noEmit -p tsconfig.app.json` or `tsc -b`).
- Backend: Step 35 configures `backend/tsconfig.json` with `strict`, `rootDir: "src"`, `outDir: "dist"` and CommonJS modules (chosen for Jest simplicity).

```ts
// backend/src/modules/recipient/recipient.service.ts (Step 162, illustrative)
const recipient = await this.repository.findById(id); // Recipient | null
if (!recipient) {
  throw new ApiError(404, "NOT_FOUND", "Recipient not found");
}
return recipient; // TypeScript now knows: Recipient
```

```ts
// noUncheckedIndexedAccess while parsing a CSV row (Step 177, illustrative)
const header = rows[0]; // string[] | undefined
if (!header) {
  return { valid: [], errors: [{ row: 1, message: "File is empty" }] };
}
```

### Common mistakes

- Using the non-null assertion `!` (`rows[0]!`) to silence an error. It removes the safety you turned on. Check the value instead.
- Turning strict mode off "for now" when you meet many errors. It never gets turned back on.
- Forgetting that `tsx` (dev) does **not** type-check. Your app may run while `npm run typecheck` fails. Run the typecheck in every step's checklist.

### Interview answer

"I run both the frontend and backend with `strict: true` plus `noUncheckedIndexedAccess`. That means `null` is never hidden inside another type, there's no implicit `any`, and even array access returns `T | undefined`. In my project that caught real bugs — for example, forgetting that `findById` can return `null`, or that the first row of an uploaded CSV might not exist. I also run `tsc --noEmit` as a separate script, because `tsx` in development doesn't type-check."

---

## 2. Interfaces vs type aliases

### What it is

Both describe the shape of data.

- An **interface** describes an object shape and can be extended with `extends` or implemented by a class with `implements`. Interfaces with the same name in the same scope **merge** (that is how declaration merging works, see topic 6).
- A **type alias** can name **any** type: object shapes, unions, literal types, function types, mapped types, the result of `z.infer`.

### Why it matters here

The difference is small in practice, so the project uses a simple convention and sticks to it. Consistency is more valuable than the choice itself.

### Project convention

- Use **`interface`** for:
  - object contracts that classes implement: `RecipientRepository`, `UserRepository`, `Importer`, `MessageSender`, `ConsentChecker`, `RoleReader`
  - component props: `ButtonProps`, `TableProps<T>`
  - DTO object shapes: `Recipient`, `ApiSuccess<T>`, `Paginated<T>`
- Use **`type`** for:
  - unions and literal types: `Role`, `Channel`, `DeliveryStatus`, `ApiResponse<T>`, `SendResult`
  - types derived from Zod: `type LoginInput = z.infer<typeof loginSchema>`
  - mapped or utility results: `type UpdateRecipientInput = Partial<CreateRecipientInput>`

### Example from this project

```ts
// backend/src/modules/recipient/recipient.repository.ts (Step 167)
export interface RecipientRepository {
  findById(id: string): Promise<Recipient | null>;
  findByEmail(email: string): Promise<Recipient | null>;
  create(input: RecipientInput): Promise<Recipient>;
}

export class MongoRecipientRepository implements RecipientRepository {
  // ...
}
```

```ts
// frontend/src/types/auth.types.ts (Step 61)
export type Role = "admin" | "viewer";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}
```

### Common mistakes

- Trying to write a union with `interface` (it is not possible; use `type`).
- Accidentally merging two interfaces with the same name in one file and getting a confusing combined shape.
- Prefixing every interface with `I` everywhere. This project avoids the prefix. The one exception is `IRecipientService` in Step 219, whose name deliberately signals the "fat interface" before the ISP refactor.

### Interview answer

"In practice interfaces and types are interchangeable for object shapes. My convention is: interfaces for contracts and object shapes — things a class implements, like `RecipientRepository` or `Importer`, and React props — and type aliases for unions like `Role` or `Channel`, and for types inferred from Zod. Interfaces can also be merged, which I use once on purpose to add `user` to Express's `Request`."

---

## 3. Union and literal types

### What it is

A **literal type** is a type with exactly one value, like `"admin"`. A **union** combines types with `|`: `"admin" | "viewer"` means "one of these two strings, nothing else".

### Why it matters here

Roles, channels and delivery statuses are small fixed sets. With a plain `string`, a typo like `"admn"` compiles and fails at runtime. With a union, it is a compile error, and editors autocomplete the allowed values.

### Example from this project

```ts
// backend/src/modules/auth/auth.types.ts (Step 49)
export type Role = "admin" | "viewer";

// backend/src/modules/channel/senders/sender.interface.ts (Step 195)
export type Channel = "email" | "sms";

// backend/src/modules/delivery (Step 203; "skipped" added in Step 219)
export type DeliveryStatus = "sent" | "failed" | "skipped";
```

Keep the runtime list and the type in sync by deriving one from the other:

```ts
export const CHANNELS = ["email", "sms"] as const;
export type Channel = (typeof CHANNELS)[number]; // "email" | "sms"

// Mongoose schema: enum: CHANNELS
// Zod schema:      z.enum(CHANNELS)
```

`as const` makes the array readonly and keeps the literal values, so `(typeof CHANNELS)[number]` becomes the union.

When `skipped` is added in Step 219, every `switch` over `DeliveryStatus` that lacks a `skipped` case can be found by the compiler with an exhaustiveness check:

```ts
function statusColor(status: DeliveryStatus): string {
  switch (status) {
    case "sent":
      return "green";
    case "failed":
      return "red";
    case "skipped":
      return "gray";
    default: {
      const unreachable: never = status; // error if a case is missing
      return unreachable;
    }
  }
}
```

The same idea is useful for the `Badge` color on the Delivery Logs page (Step 206).

### Common mistakes

- Declaring the union in three places (Mongoose enum, Zod enum, TS type) and letting them drift. Derive them from one constant.
- Widening by accident: `const channel = "email"` is `"email"`, but `let channel = "email"` is `string`.
- Trusting the type for data that comes from outside (request body, query string). The union only describes what you **expect**; Zod checks what you actually **got**.

### Interview answer

"I use string literal unions for small fixed sets: `Role` is `'admin' | 'viewer'`, `Channel` is `'email' | 'sms'`, and delivery status is `'sent' | 'failed' | 'skipped'`. I define the values once as an `as const` array and derive the type from it, so the Mongoose enum, the Zod enum and the TypeScript type never drift. When I added the `skipped` status, an exhaustive `switch` with a `never` check showed me every place I had to update."

---

## 4. Generics

### What it is

A generic is a type with a **parameter**. Like a function takes values, a generic type takes types. `Paginated<T>` means "a page of something"; `Paginated<Recipient>` is "a page of recipients".

### Why it matters here

Several shapes in the project are the same for different data: a page of recipients and a page of delivery logs, a success response with any payload, a table of any row type. Generics let you write the shape once and keep full type safety.

### Example from this project

**`Paginated<T>` and `ApiResponse<T>`** — `backend/src/shared/types/common.ts` and `frontend/src/types/api.types.ts` (Step 119):

```ts
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> { success: true; data: T }
export interface ApiErrorBody {
  success: false;
  error: { code: string; message: string; details?: unknown };
}
export type ApiResponse<T> = ApiSuccess<T> | ApiErrorBody;
```

Used for `GET /api/recipients` (`Paginated<Recipient>`) and `GET /api/deliveries` (`Paginated<DeliveryLog>`, Step 205).

**`Table<T>`** — `frontend/src/components/ui/Table.tsx` (Step 114):

```tsx
export interface Column<T> {
  header: string;
  render: (row: T) => React.ReactNode;
}

export interface TableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getRowKey: (row: T) => string;
}

export function Table<T>({ rows, columns, getRowKey }: TableProps<T>) {
  return (
    <table>
      <thead>
        <tr>{columns.map((c) => <th key={c.header}>{c.header}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={getRowKey(row)}>
            {columns.map((c) => <td key={c.header}>{c.render(row)}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

When you write `<Table rows={recipients} columns={recipientColumns} ... />`, TypeScript infers `T = Recipient`, so `render: (row) => row.emial` is a compile error.

**`Record<FileType, Importer>`** — `backend/src/modules/import/import.service.ts` (Step 188):

```ts
type FileType = "csv" | "xlsx" | "json";

const importers: Record<FileType, Importer> = {
  csv: new CsvImporter(),
  xlsx: new ExcelImporter(),
  json: new JsonImporter(), // Step 189
};
```

`Record<K, V>` is a built-in generic: an object whose keys are exactly `K` and whose values are `V`. If you add `"xml"` to `FileType` but forget to register an importer, the object literal fails to compile. The sender registry (Step 198) uses `Record<Channel, MessageSender>` the same way.

### Common mistakes

- Making something generic "just in case". The brief says: no clever generics you cannot explain. Each generic above has at least two real uses.
- Writing `Paginated<any>` because the item type is unknown at that moment. Use the real type or `unknown`.
- Adding constraints you do not need (`<T extends object>`) — or forgetting one you do need (if `Table` read `row.id`, it would need `<T extends { id: string }>`; the project uses `getRowKey` instead).

### Interview answer

"I use generics where the same shape appears for different data. `Paginated<T>` is used for both recipients and delivery logs, and `ApiResponse<T>` wraps every response. On the frontend, my `Table<T>` takes rows and a columns config, and TypeScript infers `T` from the rows, so each column's render function is fully typed. And my importer registry is a `Record<FileType, Importer>`, so adding a new file type without registering an importer is a compile error."

---

## 5. Zod and `z.infer`

### What it is

Zod is a library that **validates data at runtime** and **produces TypeScript types** from the same schema. `z.infer<typeof schema>` extracts the type.

TypeScript types disappear when the code is compiled. They cannot check a JSON body sent by a stranger. Zod can.

### Why it matters here

Without Zod you would write the same rule twice: once as a TS interface and once as manual `if` checks. Sooner or later they disagree. With Zod, the schema is the **single source of truth** for both validation and types.

### Example from this project

Login schema — `backend/src/modules/auth/auth.validation.ts` (Step 51):

```ts
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1, "Password is required"),
});

export type LoginInput = z.infer<typeof loginSchema>;
// { email: string; password: string }
```

Recipient schemas — inline in the controller at `step0` (Step 104), moved to `recipient.validation.ts` at Step 160:

```ts
export const createRecipientSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/).optional(),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(10).default([]),
});

export type RecipientInput = z.infer<typeof createRecipientSchema>;
```

Environment variables — `backend/src/shared/config/index.ts` (Step 42):

```ts
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]),
  PORT: z.coerce.number().default(5000),
  MONGO_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("1h"),
  CORS_ORIGIN: z.string().url(),
});

export const config = envSchema.parse(process.env); // fails fast
```

Query parameters with `z.coerce` — list query (Step 124):

```ts
export const listRecipientsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
});
```

Everything in a query string arrives as a **string** (`"2"`, not `2`). `z.coerce.number()` converts it first, then validates it. Without coercion, `z.number()` would reject every request.

Frontend forms — `frontend/src/validation/auth.schema.ts` (Step 28) and `recipient.schema.ts` (Step 97) feed React Hook Form through `zodResolver`, and the form value types come from `z.infer`.

### Common mistakes

- Declaring an interface **and** a schema for the same data. Pick the schema and infer the type.
- Using `schema.parse` inside a controller and forgetting the error case. In this project, `validate()` (Step 160) does the parsing and the `errorHandler` (Step 159) turns a `ZodError` into a 400.
- Using `z.coerce.boolean()` for query strings: `"false"` coerces to `true` because any non-empty string is truthy. Use `z.enum(["true", "false"]).transform((v) => v === "true")`.
- Using the input type when you meant the output type. With `.default([])`, the **output** type has `tags: string[]`, but the **input** type (`z.input<typeof schema>`) has `tags?: string[]`.

### Interview answer

"TypeScript types don't exist at runtime, so they can't protect me from a bad request body. I use Zod schemas as the single source of truth: the schema validates the data, and `z.infer` gives me the TypeScript type, so they can never disagree. I use it for request bodies, query parameters — with `z.coerce` because query values are always strings — environment variables at startup, and on the frontend for React Hook Form through `zodResolver`."

---

## 6. Express declaration merging for `req.user`

### What it is

**Declaration merging** means that two `interface` declarations with the same name in the same scope are combined into one. You can use it to **add** properties to a library's types without editing the library.

### Why it matters here

After `authenticate` verifies the JWT (Step 70), it stores the user on the request: `req.user = { id, role }`. Express's `Request` type does not have a `user` property, so TypeScript would complain. The bad fixes are `(req as any).user` or a custom `AuthRequest` type you must cast to in every controller.

### Example from this project

`backend/src/shared/types/express.d.ts` (Step 69):

```ts
import type { Role } from "../../modules/auth/auth.types";

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: Role };
    }
  }
}

export {};
```

- `declare global` reaches the global `Express` namespace that `@types/express` declares.
- `user` is **optional**, because it only exists after `authenticate` runs. A route without `authenticate` has no user.
- `export {}` makes the file a module, which is required for `declare global` to work.

Using it in a controller:

```ts
// GET /api/auth/me (Step 71)
export const me = asyncHandler(async (req, res) => {
  if (!req.user) throw new ApiError(401, "UNAUTHORIZED", "Not authenticated");
  const user = await authService.getById(req.user.id);
  res.json({ success: true, data: { user } });
});
```

### Common mistakes

- The file is not included by `tsconfig.json` (`include` must cover `src/**/*`), so the merge silently does not happen.
- ts-jest or `tsx` not seeing the file. Keeping it under `src/` and imported types inside it working is usually enough; if tests complain, check the Jest `tsconfig`.
- Making `user` required. Then TypeScript claims it always exists, even on public routes, and you lose the safety.
- Writing `declare module "express"` instead of augmenting the `Express` namespace — `Request` is declared in the global `Express` namespace in `@types/express-serve-static-core`.

### Interview answer

"My `authenticate` middleware puts the decoded user on `req.user`. Express's `Request` type doesn't know about that, so instead of casting to `any`, I use declaration merging in `express.d.ts`: I reopen the global `Express.Request` interface and add an optional `user` with `id` and `role`. It's optional on purpose, because it only exists after authentication, so controllers have to check it — which TypeScript enforces."

---

## 7. `unknown` vs `any`

### What it is

- `any` switches type checking **off**. You can call anything on it, and it spreads silently into other variables.
- `unknown` means "I don't know what this is **yet**". You cannot use it until you **narrow** it with a check.

Rule in this project: **no `any`**. Use `unknown` and narrow.

### Why it matters here

Values from the outside world are truly unknown: caught errors, `JSON.parse` results, uploaded file contents, Axios errors, `details` in error responses. `unknown` forces you to handle the "it's not what I expected" case.

### Example from this project

**Catch blocks** — with `useUnknownInCatchVariables` (part of `strict`), `catch (error)` gives `error: unknown`.

**`getErrorMessage(unknown)`** — `frontend/src/api/errors.ts` (Step 64):

```ts
import axios from "axios";
import type { ApiErrorBody } from "../types/api.types";

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) return "Cannot reach the server. Check your connection.";
    return error.response.data?.error.message ?? "Request failed.";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
```

- `axios.isAxiosError` is a **type guard**: inside the `if`, `error` is an `AxiosError`.
- No `response` means a network error or timeout, not a server error.

**JSON parsing in `JsonImporter`** — `backend/src/modules/import/importers/json.importer.ts` (Step 189):

```ts
async parse(buffer: Buffer): Promise<ImportResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(buffer.toString("utf8"));
  } catch {
    return { valid: [], errors: [{ row: 0, message: "File is not valid JSON" }] };
  }
  if (!Array.isArray(parsed)) {
    return { valid: [], errors: [{ row: 0, message: "JSON must be an array of recipients" }] };
  }
  // each item is still unknown: validate it with createRecipientSchema.safeParse(item)
  return this.validateRows(parsed);
}
```

`JSON.parse` returns `any` in TypeScript's built-in types. Assigning it to a variable typed `unknown` immediately stops the `any` from spreading. Notice also that the importer **returns** errors instead of throwing (the LSP contract, Step 192).

**`details?: unknown`** in `ApiErrorBody` — the shape of details depends on the error, so the frontend must narrow before using it (Step 110).

### Common mistakes

- `catch (error: any)` to "make it work". It defeats the purpose.
- `error as Error` — a cast is a promise to the compiler, not a check. A thrown string would crash `.message`.
- Using `JSON.parse(...)` directly as a typed object: `const rows: RecipientInput[] = JSON.parse(text)` compiles because of the built-in `any`, but nothing was checked.

### Interview answer

"`any` turns the type checker off; `unknown` means 'I have to check this before I use it'. I banned `any` in the project, so caught errors, `JSON.parse` results and API error details are all `unknown`. For example, my frontend `getErrorMessage(error: unknown)` uses `axios.isAxiosError` to narrow, distinguishes a network error from a server error, and falls back to `instanceof Error`. In my `JsonImporter`, the parsed file is `unknown` until I check it's an array and validate every item with Zod."

---

## 8. Type narrowing and type guards

### What it is

**Narrowing** is TypeScript following your checks and making a type more specific inside a branch. The checks it understands:

- `typeof x === "string"`
- `x instanceof Error`
- `Array.isArray(x)`
- `"key" in x`
- truthiness and equality: `if (user)`, `if (x === null)`
- a discriminant property: `if (res.success)` (topic 9)

A **type guard** is your own function that narrows. Its return type is a **type predicate**: `value is SomeType`.

### Why it matters here

Every `unknown` value in topic 7 needs narrowing. Mongoose duplicate-key errors, Axios errors and row data all arrive with types that are too wide.

### Example from this project

Error handler mapping (Step 159), `backend/src/shared/middlewares/errorHandler.ts`:

```ts
import { ZodError } from "zod";
import mongoose from "mongoose";

function isDuplicateKeyError(error: unknown): error is { code: 11000 } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// inside errorHandler(err: unknown, req, res, next)
if (err instanceof ApiError) { /* use err.statusCode, err.code */ }
else if (err instanceof ZodError) { /* 400 VALIDATION_ERROR with err.issues */ }
else if (isDuplicateKeyError(err)) { /* 409 DUPLICATE_EMAIL */ }
else if (err instanceof mongoose.Error.CastError) { /* 400 VALIDATION_ERROR */ }
else { /* 500 INTERNAL_ERROR */ }
```

Narrowing `null` from a repository (Step 143):

```ts
const recipient = await repository.findById(id);
if (!recipient) throw new ApiError(404, "NOT_FOUND", "Recipient not found");
// recipient: Recipient
```

Narrowing on the frontend by status code (Step 110 — duplicate email on the form):

```ts
if (axios.isAxiosError<ApiErrorBody>(error) && error.response?.status === 409) {
  setError("email", { message: "This email is already used" });
}
```

### Common mistakes

- Writing a type guard that lies. `function isRecipient(x: unknown): x is Recipient { return true; }` compiles. A type guard is only as correct as its body. For external data, prefer Zod's `safeParse`, which is a guard that really checks.
- Narrowing a value, then using it inside a callback where TypeScript can no longer prove it is unchanged (for `let` variables). Copy it into a `const` first.
- Forgetting `error !== null` before `"code" in error`, because `typeof null === "object"`.

### Interview answer

"Narrowing is how I safely work with `unknown` and nullable values. My error handler receives `err: unknown` and narrows it step by step: `instanceof ApiError`, `instanceof ZodError`, a custom type guard `isDuplicateKeyError` that checks `code === 11000`, then Mongoose's `CastError`. Each branch maps to a status code. I'm careful that custom type guards actually check what they claim, because TypeScript trusts them blindly."

---

## 9. Discriminated unions

### What it is

A **discriminated union** is a union of object types that all share one property with a **different literal value** in each member. That property is the "discriminant". Checking it narrows the whole object.

### Why it matters here

API responses and send results have different fields depending on success or failure. A discriminated union makes it impossible to read `data` on an error response or `messageId` on a failed send without checking first.

### Example from this project

**`ApiResponse<T>`** (Step 119) — discriminant: `success`.

```ts
function unwrap<T>(body: ApiResponse<T>): T {
  if (body.success) {
    return body.data; // ApiSuccess<T>
  }
  throw new Error(body.error.message); // ApiErrorBody
}
```

**`SendResult`** (Step 195) — discriminant: `status`. In `backend/src/modules/channel/senders/sender.interface.ts`:

```ts
export type SendResult =
  | { recipientId: string; status: "sent"; messageId: string }
  | { recipientId: string; status: "failed"; error: string }
  | { recipientId: string; status: "skipped"; error: string }; // Step 219
```

```ts
function toLog(result: SendResult): string {
  switch (result.status) {
    case "sent":
      return `sent with id ${result.messageId}`;
    case "failed":
    case "skipped":
      return `${result.status}: ${result.error}`;
  }
}
```

A `"sent"` result **must** have a `messageId`, and a `"failed"` result **must** have an `error`. With a single interface using optional fields (`messageId?: string; error?: string`), a result could have neither or both.

Note: the public API response for `POST /api/messages/send` uses the flatter shape `{ recipientId, status, messageId?, error? }` (Step 199), because JSON consumers do not benefit from the union as much. Inside the backend, the stricter union is used.

### Common mistakes

- Using `boolean` instead of literal `true` / `false` for the discriminant. `success: boolean` does not narrow. It must be `success: true` in one member and `success: false` in the other.
- Destructuring before narrowing: `const { data } = body;` fails because `data` does not exist on the error member.
- Forgetting the exhaustiveness check when adding a new variant (`skipped`). Use `never` in the `default` branch (topic 3).

### Interview answer

"My API envelope is a discriminated union: `{ success: true, data }` or `{ success: false, error }`. Because `success` is a literal type, checking it tells TypeScript exactly which shape I have, so I can't accidentally read `data` from an error. I use the same idea for `SendResult` in the channel module, where `status` is `'sent'`, `'failed'` or `'skipped'`, and only a `'sent'` result has a `messageId`."

---

## 10. Dependency injection through interfaces

### What it is

Dependency injection means a class **receives** its collaborators instead of **creating** them. In TypeScript, you type the constructor parameters with **interfaces**, so the class depends on a contract, not on a concrete implementation.

### Why it matters here

This is how the Dependency Inversion Principle becomes visible in the code (`step2`). The service never imports Mongoose; it only imports an interface. Tests pass a fake that satisfies the same interface.

### Example from this project

Repository interface and injection — Steps 167–168:

```ts
// backend/src/modules/recipient/recipient.service.ts
import type { RecipientRepository } from "./recipient.repository";

export class RecipientService {
  constructor(private readonly repository: RecipientRepository) {}

  async create(input: RecipientInput): Promise<Recipient> {
    const existing = await this.repository.findByEmail(input.email);
    if (existing) throw new ApiError(409, "DUPLICATE_EMAIL", "Email already exists");
    return this.repository.create(input);
  }
}
```

- `private readonly repository` is a **parameter property**: it declares the field and assigns it in one line. `readonly` prevents swapping it later.
- `import type` makes it clear that only the type is used. The import disappears from the compiled JavaScript.

Small interfaces for ISP — Step 221:

```ts
// backend/src/modules/consent/consent.checker.ts
export interface ConsentChecker {
  isOptedIn(recipientId: string, channel: Channel): Promise<boolean>;
}

// shared/middlewares/roleCheck.ts depends on:
export interface RoleReader {
  getUserRole(userId: string): Promise<Role>;
}
```

Wiring by hand in `index.ts` (no DI library):

```ts
const repository = new MongoRecipientRepository();
export const recipientService = new RecipientService(repository);
```

In a unit test:

```ts
const service = new RecipientService(new InMemoryRecipientRepository());
```

### Common mistakes

- Defining the interface but still importing the concrete class somewhere inside the service ("leaky" dependency).
- Creating the dependency inside the constructor (`this.repository = new MongoRecipientRepository()`). That is not injection; the class still decides.
- Making interfaces too big (that is exactly the `step6a` problem) or creating an interface for something that has only one implementation and no test need. The brief says: do not introduce an abstraction before showing the problem.

### Interview answer

"My services get their dependencies through the constructor, typed with interfaces. `RecipientService` takes a `RecipientRepository`, which is an interface — it never imports Mongoose. In production, the module's `index.ts` passes a `MongoRecipientRepository`; in unit tests I pass an `InMemoryRecipientRepository`. I don't use a DI library; the manual wiring is a few lines and very easy to explain."

---

## 11. Structural typing and why it does not guarantee LSP

### What it is

TypeScript uses **structural typing**: a value is compatible with a type if it has the right **shape**, whatever its name or class. A class does not even need `implements Importer` to be accepted where an `Importer` is expected — matching methods are enough.

### Why it matters here

The Liskov Substitution Principle says a subtype must be usable anywhere its base type is used **without surprising behavior**. TypeScript checks shapes: method names, parameter types, return types. It does **not** check behavior: whether a method throws, has side effects, returns an empty list vs `null`, or keeps a promise it made in documentation.

### Example from this project

The `Importer` contract (Step 186):

```ts
// backend/src/modules/import/importers/importer.interface.ts
export interface ImportResult {
  valid: RecipientInput[];
  errors: { row: number; message: string }[];
}

/**
 * Contract (Step 192):
 * - Never throws for row-level problems; puts them in `errors`.
 * - Row numbers are 1-based and include the header offset.
 * - Every input row ends up in exactly one of `valid` or `errors`.
 */
export interface Importer {
  parse(buffer: Buffer): Promise<ImportResult>;
}
```

The bad `ExcelImporter` at `step4a` (Step 191) compiles but breaks the contract:

```ts
export class ExcelImporter implements Importer {
  async parse(buffer: Buffer): Promise<ImportResult> {
    const rows = readRows(buffer);
    if (rows.some(isInvalidRow)) {
      throw new Error("Invalid Excel row"); // behavior violation: throws
    }
    return { rows } as unknown as ImportResult; // shape violation hidden by a cast
  }
}
```

- The `throw` is invisible to TypeScript. `Promise<ImportResult>` says nothing about rejection.
- The double cast `as unknown as ImportResult` tells the compiler to stop checking.
- The service then crashes or reports "0 imported" for a file that had good rows.

The fix (Step 193) is not a type change; it is a **behavior** change plus a **contract test** (Step 192) that runs the same expectations against every importer. Senders follow the same rule (Steps 196–197): they never throw for a bad address, they return `{ status: "failed", error }`.

### Common mistakes

- Believing "it compiles, so it is substitutable".
- Using `as` casts to make a mismatching class fit an interface.
- Documenting the contract only in your head. Write it in TSDoc on the interface and enforce it with contract tests.

### Interview answer

"TypeScript is structurally typed — it checks that an object has the right shape. But LSP is about behavior too. In my project, a bad `ExcelImporter` had the right method signature but threw on bad rows and returned a different shape behind a cast. It compiled fine and broke the import service at runtime. So I wrote the contract down in TSDoc on the `Importer` interface and added a shared contract test suite that runs against every importer. Types check shape; tests check behavior."

---

## 12. Type-safe API responses on the frontend

### What it is

Making sure the data your React code uses has the **type you expect**, and that the envelope (`success`, `data`, `error`) is handled in **one place**, not in every component.

### Why it matters here

Axios returns `response.data` as whatever generic you pass, defaulting to `any`. If every component reads `res.data.data.items`, mistakes are easy and the envelope leaks everywhere.

### Example from this project

Typed API module — `frontend/src/api/recipients.api.ts` (Steps 108, 121, 128):

```ts
import { apiClient } from "./client";
import type { ApiSuccess, Paginated } from "../types/api.types";
import type { Recipient, CreateRecipientInput } from "../types/recipient.types";

export interface ListRecipientsParams {
  page: number;
  limit: number;
  search?: string;
  tag?: string;
}

export async function listRecipients(
  params: ListRecipientsParams,
  signal?: AbortSignal,
): Promise<Paginated<Recipient>> {
  const res = await apiClient.get<ApiSuccess<Paginated<Recipient>>>("/recipients", {
    params,
    signal,
  });
  return res.data.data;
}

export async function createRecipient(input: CreateRecipientInput): Promise<Recipient> {
  const res = await apiClient.post<ApiSuccess<Recipient>>("/recipients", input);
  return res.data.data;
}
```

Why `ApiSuccess<T>` and not `ApiResponse<T>` here: Axios **rejects** the promise for any non-2xx status, so if the code reaches `return`, the body is the success shape. Error bodies are handled by `getErrorMessage` (topic 7) in the `catch`.

Auth module — `frontend/src/api/auth.api.ts` (Step 62):

```ts
export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export async function login(input: LoginInput): Promise<LoginResponse> {
  const res = await apiClient.post<ApiSuccess<LoginResponse>>("/auth/login", input);
  return res.data.data;
}
```

Hooks and components only see `Paginated<Recipient>`, `Recipient` or `LoginResponse`. They never see Axios or the envelope.

### The honest limitation

The generic passed to `apiClient.get<...>` is a **promise you make**, not a check. If the backend changes the response shape and you forget to update `frontend/src/types`, TypeScript will not notice. The brief deliberately forbids type-sharing tooling, so this project relies on:

- keeping DTOs in `frontend/src/types/*.types.ts` in sync by hand,
- integration tests on the backend that assert response shapes,
- frontend tests with realistic mock data.

Optionally, you could parse responses with Zod on the frontend too; the project does not, to keep things simple.

### Common mistakes

- Returning the whole Axios response from API functions, so components do `res.data.data`.
- Typing the result as `ApiResponse<T>` and then forgetting to check `success`.
- Forgetting to pass `signal` for cancellation (Step 136), or typing it as `any`.

### Interview answer

"Each backend module has a typed API file on the frontend, like `recipients.api.ts`. Every function calls the shared Axios client with a generic like `ApiSuccess<Paginated<Recipient>>` and returns just the unwrapped `data`. So hooks and components work with clean domain types and never see Axios or the envelope. Errors go through one `getErrorMessage(unknown)` function. I'm aware the Axios generic is a promise, not a runtime check, so I keep DTOs in sync by hand and back them with integration tests."

---

## 13. React typing

### What it is

Typing React components, events, state and context so that misuse is a compile error.

### Why it matters here

The UI has many reusable components (`TextInput`, `Button`, `Table<T>`, `FormField`) and shared context. Good types make them safe to reuse and self-documenting.

### 13.1 Props interfaces

```tsx
// frontend/src/components/ui/Alert.tsx (Step 30)
interface AlertProps {
  variant: "error" | "success" | "info";
  children: React.ReactNode;
}

export function Alert({ variant, children }: AlertProps) {
  return <div role="alert" data-variant={variant}>{children}</div>;
}
```

The project writes components as plain functions with typed props instead of `React.FC`. Both work; plain functions are simpler and do not add an implicit `children`.

### 13.2 Extending native props: `ButtonHTMLAttributes` and `ComponentProps`

```tsx
// frontend/src/components/ui/Button.tsx (Step 22 — frontend LSP example)
import type { ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  isLoading?: boolean;
}

export function Button({
  variant = "primary",
  isLoading = false,
  disabled,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} disabled={disabled || isLoading} data-variant={variant} {...rest}>
      {isLoading ? "Please wait..." : children}
    </button>
  );
}
```

Because `ButtonProps` extends the native attributes and forwards `...rest`, `Button` accepts `onClick`, `type="submit"`, `aria-label`, `form` and everything else a `<button>` accepts. That is what makes it substitutable for a native button.

`ComponentProps<"input">` is an alternative that reads the props of any intrinsic element:

```tsx
// frontend/src/components/ui/TextInput.tsx (Step 19)
import type { ComponentProps } from "react";

interface TextInputProps extends ComponentProps<"input"> {
  label: string;
  error?: string;
}
```

Defaulting `type = "button"` is a deliberate safety choice: a plain `<button>` inside a form defaults to `submit`, which causes surprising submits.

### 13.3 Event types: `FormEvent` and `ChangeEvent`

```tsx
// Step 23 — LoginPage before React Hook Form
import type { ChangeEvent, FormEvent } from "react";

function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
  setEmail(event.target.value);
}

function handleSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  console.log({ email, password });
}
```

The generic parameter tells TypeScript which element fired the event, so `event.target.value` is typed. For the file input on the Import page (Step 181), `event.target.files` is `FileList | null` — another place to narrow.

### 13.4 Typed `useState`

```tsx
const [email, setEmail] = useState(""); // inferred: string
const [file, setFile] = useState<File | null>(null); // needs the generic
const [errors, setErrors] = useState<Partial<Record<"email" | "password", string>>>({});
const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set()); // Step 200
```

When the initial value is `null` or an empty array, TypeScript cannot guess the final type. Write the generic.

### 13.5 Typed Context with an `undefined` default and a guard hook

```tsx
// frontend/src/context/AuthContext.tsx (Step 73)
import { createContext } from "react";
import type { AuthUser } from "../types/auth.types";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
```

```ts
// frontend/src/hooks/useAuth.ts (Step 74)
import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
```

Why `undefined` as the default instead of a fake object: a fake default (`{ user: null, login: async () => {} }`) silently hides the bug "I forgot the provider". With `undefined` plus a guard, the mistake fails loudly, and every consumer gets a non-optional `AuthContextValue`. `ToastContext` (Step 111) follows the same pattern.

### 13.6 Typed hooks

```ts
// frontend/src/hooks/useDebounce.ts (Step 134)
export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
```

A tiny generic: the hook returns the same type it receives.

```ts
// frontend/src/hooks/usePermissions.ts (Step 212 — ISP)
type Action = "recipient:write" | "import" | "message:send" | "consent:write";

export function usePermissions(): { can: (action: Action) => boolean } {
  const { user } = useAuth();
  return { can: () => user?.role === "admin" };
}
```

Components only see `can(action)`, not the whole user.

### Common mistakes

- Forgetting `...rest` forwarding, so `disabled` or `aria-*` do nothing (the Step 22 counter-example).
- `useState([])` — inferred as `never[]`. Write `useState<Recipient[]>([])`.
- `createContext<AuthContextValue>({} as AuthContextValue)` — a cast that hides the missing-provider bug.
- Using `React.MouseEvent` on a form submit handler instead of `FormEvent<HTMLFormElement>`.

### Interview answer

"I type props with interfaces, and for reusable primitives I extend the native element props — my `Button` extends `ButtonHTMLAttributes<HTMLButtonElement>` and forwards the rest, so it works anywhere a native button does. Events are typed with `FormEvent` and `ChangeEvent` generics. For context, I create it with `undefined` as the default and expose it only through a `useAuth` hook that throws if there's no provider, so consumers always get a fully typed value and a missing provider fails loudly."

---

## 14. `ImportMetaEnv` typing for Vite env

### What it is

Vite exposes environment variables that start with `VITE_` on `import.meta.env`. By default TypeScript only knows the built-in ones (`MODE`, `DEV`, `PROD`). You declare your own in `vite-env.d.ts`.

### Why it matters here

`import.meta.env.VITE_API_URL` is used to build the Axios client. Without typing, a typo like `VITE_API_ULR` silently becomes `undefined` and every request goes to the wrong URL.

### Example from this project

`frontend/src/vite-env.d.ts` (Step 59):

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

`frontend/src/api/client.ts` (Step 60):

```ts
const baseURL = import.meta.env.VITE_API_URL;
if (!baseURL) {
  throw new Error("VITE_API_URL is not set. Copy .env.example to .env.");
}
```

This is declaration merging again (topic 6): Vite declares an empty `ImportMetaEnv`, and you add properties to it.

### Common mistakes

- Forgetting the `VITE_` prefix: the variable is not exposed to the browser at all.
- Putting secrets in `VITE_*` variables. They are bundled into public JavaScript.
- Declaring the variable as `string` and trusting it. The declaration does not make it exist; the runtime check above does.
- Changing `.env` and not restarting the dev server.

### Interview answer

"On the frontend my only env variable is `VITE_API_URL`. I declare it in `vite-env.d.ts` by extending the `ImportMetaEnv` interface, so `import.meta.env.VITE_API_URL` is typed and typos are compile errors. I still check at runtime that it's set, because a type declaration doesn't make the variable exist. And I never put secrets there, because anything prefixed `VITE_` ends up in the public bundle."

---

## 15. Utility types used in the project

### What it is

Built-in generic types that transform other types. The ones used here:

- `Partial<T>` — every property becomes optional
- `Pick<T, K>` — keep only some properties
- `Omit<T, K>` — remove some properties
- `Readonly<T>` — properties cannot be reassigned
- `Record<K, V>` — an object with keys `K` and values `V` (see topic 4)

### Why it matters here

They let you derive related types from one source instead of copying fields, so when `Recipient` changes, the derived types change with it.

### Examples from this project

**`Partial` for PATCH** (Step 147):

```ts
// backend: derived from the Zod schema
export const updateRecipientSchema = createRecipientSchema.partial();
export type UpdateRecipientInput = z.infer<typeof updateRecipientSchema>;

// frontend: frontend/src/types/recipient.types.ts
export type UpdateRecipientInput = Partial<CreateRecipientInput>;
```

A PATCH request may send only the fields that changed (Step 149). One extra rule: an empty body `{}` is valid for `Partial`, but you may want to reject it with `.refine((v) => Object.keys(v).length > 0)`.

**`Pick` and `Omit` for DTOs**:

```ts
// frontend/src/types/recipient.types.ts (Step 93)
export interface Recipient {
  id: string;
  name: string;
  email: string;
  phone?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type CreateRecipientInput = Omit<Recipient, "id" | "createdAt" | "updatedAt">;
```

```ts
// The public user shape never includes passwordHash (Steps 49, 53)
interface UserDocument {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}
export type PublicUser = Omit<UserDocument, "passwordHash">;

// The JWT payload needs only two fields
export type TokenUser = Pick<UserDocument, "id" | "role">;
```

Note that dates are `string` on the frontend, because JSON has no date type. On the backend, Mongoose gives you `Date`.

**`Readonly`**:

```ts
// mock data must not be mutated by tests or components (Step 113)
export const mockRecipients: ReadonlyArray<Readonly<Recipient>> = [ /* ... */ ];

// config object exported from shared/config/index.ts (Step 42)
export const config: Readonly<Env> = Object.freeze(envSchema.parse(process.env));
```

`Readonly` is a compile-time rule; `Object.freeze` is the runtime version. They are often used together for configuration.

### Common mistakes

- Using `Partial<Recipient>` for create input, which makes required fields optional.
- `Omit` with a misspelled key: `Omit<T, "passwordhash">` does **not** error, it just removes nothing. Double-check keys (or use `Pick` for an allow-list, which does check keys).
- Expecting `Readonly` to be deep. It only freezes the first level; `config.nested.value` can still change unless you use `Readonly` on nested types too.

### Interview answer

"I derive types instead of copying them. For PATCH I use `Partial` of the create type — on the backend via Zod's `.partial()` — so clients can send only changed fields. `CreateRecipientInput` is `Omit<Recipient, 'id' | 'createdAt' | 'updatedAt'>`, and the public user is `Omit` of the document without `passwordHash`. My config and mock data are `Readonly`, so nothing mutates them by accident. When `Recipient` changes, all these derived types update automatically."

---

## Quick reference: where each concept first appears

- Strict mode — Step 10 (frontend), Step 35 (backend)
- Typed events (`FormEvent`, `ChangeEvent`) — Steps 20, 23
- Native-props components (`ButtonHTMLAttributes`, `ComponentProps`) — Steps 19, 22
- Zod + `z.infer` (frontend forms) — Step 28, Step 97
- Zod env validation — Step 42
- Literal union `Role` — Step 49
- Zod + `z.infer` (backend) — Step 51
- `ImportMetaEnv` — Step 59
- DTO types — Step 61
- Typed API modules — Step 62
- `unknown` + `getErrorMessage` + `axios.isAxiosError` — Step 64
- Declaration merging `req.user` — Step 69
- Typed Context + guard hook — Steps 73–74
- `Omit` for create input — Step 93
- Generic `Table<T>` — Step 114
- `ApiResponse<T>`, `Paginated<T>` — Step 119
- `z.coerce` for query params — Step 124
- Generic `useDebounce<T>` — Step 134
- `Partial` for PATCH — Step 147
- Type guards in the error handler — Step 159
- Interfaces for DI — Steps 167–168
- `Record<FileType, Importer>` — Step 188
- `unknown` in `JsonImporter` — Step 189
- Structural typing vs LSP — Steps 190–193
- Discriminated union `SendResult` — Step 195
- `Record<Channel, MessageSender>` — Step 198
- `never` exhaustiveness for `skipped` — Step 219
- Small interfaces `ConsentChecker`, `RoleReader` — Step 221
