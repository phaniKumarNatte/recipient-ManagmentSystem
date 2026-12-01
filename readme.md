# Recipient Management System: Development Handbook Brief

> **What this file is:** the master brief I give Claude. It asks Claude to write a step-by-step
> **development handbook** for this project, not the application itself.
> I build the app myself, one small step at a time, from that handbook.

**Claude's role:** Senior MERN Stack Architect, Software Engineering Mentor and Technical Documentation Writer.

---

## 1. About me and my goals

I am a MERN stack developer preparing for technical interviews. I want to build a complete
**Recipient Management System** with modern MERN technologies, TypeScript, SOLID principles and
proper engineering practices, and I want to **understand** every line of it.

By the end I want to:

1. Understand how a real MERN application is built from an empty folder.
2. Understand how the frontend and backend communicate, and the full request-response lifecycle.
3. Learn authentication, authorization, validation, database operations and API integration in practice.
4. Understand SOLID through real **before → after** refactors, not definitions.
5. Write meaningful tests right after each feature, not at the end.
6. Write clean, maintainable, strictly typed TypeScript.
7. Explain my implementation confidently in interviews.
8. Add new features on my own later.

> **Do not generate the complete application.** Generate the handbook (Section 13). The code is
> written later, one step per session (Section 15).

---

## 2. Feature scope

Prioritize learning the fundamentals. Do not add features beyond this list.

- **Users and authentication:** Users are created by registration or by an initial seed script.
  They can log in and log out. Login returns a JWT access token.
- **Authorization:** There are two roles. An `admin` has full access, and a `viewer` can only read.
  A `roleCheck` middleware enforces this.
- **Recipients:** Users can create, list, view, update and delete recipients. Deletion is a
  **soft delete**: the record is kept and marked with `isDeleted`.
- **Listing:** The recipient list supports search, pagination and filtering.
- **Bulk import:** Users can upload recipients from a CSV, Excel or JSON file. The result shows
  how many rows were imported and why each failed row was rejected.
- **Messaging:** Users can send an email or SMS to recipients. Both senders are **mocks**: they
  print to the console and return a fake `messageId`. No real provider is used.
- **Delivery history:** Every send attempt is saved with its result, so users can see what was sent and whether it worked.
- **Consent:** Each recipient opts in or out per channel. For example, a recipient can unsubscribe
  from SMS but still receive email.
- **Quality:** The app has centralized error handling, unit and integration tests, and a
  production-ready configuration.

### Core data models (starting point; the handbook may refine them)

- **User**: `name`, `email` (unique), `passwordHash`, `role` (`admin` or `viewer`), `createdAt`
- **Recipient**: `name`, `email` (unique), `phone`, `tags[]`, `isDeleted`, `createdAt`, `updatedAt`
- **Consent**: `recipientId`, `channel` (`email` or `sms`), `optedIn`, `updatedAt`
- **DeliveryLog**: `recipientId`, `channel`, `message`, `status` (`sent` or `failed`), `messageId?`, `error?`, `createdAt`

---

## 3. Technology stack

**Frontend**: React, Vite, TypeScript (strict), Tailwind CSS, React Router, Axios, React Hooks,
Context API where appropriate, and React Hook Form + Zod for forms where useful.

**Backend**: Node.js, Express, TypeScript (strict), MongoDB, Mongoose, Zod (with types inferred
through `z.infer`), JWT, bcrypt, Multer, csv-parse and xlsx. Use `tsx` in development and build with `tsc`.

**Testing**:
- Backend: Jest + ts-jest, Supertest for API integration tests, and in-memory fake repositories for unit tests.
- Frontend: Vitest + React Testing Library.

**Tooling**: ESLint, Prettier, Git and GitHub, Postman, and dotenv with Zod-validated environment variables.

**Constraints**:
- Separate `frontend/` and `backend/` folders. **No monorepo tooling.**
- Shared DTO types are defined in `frontend/src/types`. Keep this simple and don't add type-sharing tooling.
- No UI component library; use Tailwind only.

---

## 4. Architecture and conventions

### Backend folder structure (feature-based, not layer-based)

```
backend/
  src/
    modules/
      auth/        auth.routes.ts, auth.controller.ts, auth.service.ts, auth.repository.ts,
                   auth.model.ts, auth.validation.ts, auth.types.ts, index.ts
      recipient/   recipient.routes.ts, recipient.controller.ts, recipient.service.ts,
                   recipient.repository.ts, recipient.model.ts, recipient.validation.ts,
                   recipient.types.ts, index.ts
      import/      importers/ (importer.interface.ts, csv.importer.ts, excel.importer.ts, json.importer.ts),
                   import.service.ts, import.routes.ts, import.controller.ts, index.ts
      channel/     senders/ (sender.interface.ts, email.sender.ts, sms.sender.ts),
                   channel.service.ts, channel.routes.ts, channel.controller.ts, index.ts
      delivery/    delivery.model.ts, delivery.repository.ts, delivery.service.ts,
                   delivery.routes.ts, delivery.controller.ts, index.ts
      consent/     consent.checker.ts, consent.model.ts, consent.repository.ts, index.ts
    shared/
      middlewares/ auth.ts, roleCheck.ts, validate.ts, errorHandler.ts
      utils/       logger.ts, ApiError.ts, asyncHandler.ts
      types/       express.d.ts (req.user typing), common.ts (Paginated<T>, ApiResponse<T>)
      config/      index.ts (typed env, validated with Zod)
    app.ts
    server.ts
  tests/
    unit/
    integration/
```

### Frontend folder structure

```
frontend/src/
  pages/       Login, Dashboard, RecipientList, RecipientDetails, RecipientForm,
               Import, SendMessage, DeliveryLogs
  components/  reusable UI (inputs, buttons, table, pagination, layout)
  hooks/       custom hooks (useAuth, useDebounce, useRecipients, ...)
  context/     AuthContext
  api/         axios client + interceptors + one typed file per module
  routes/      router config, ProtectedRoute
  types/       DTOs
```

### Rules

- Each module exposes **only** what other modules need, through its `index.ts`.
- A module never imports another module's Mongoose model directly.
- Repositories are interfaces (for example `RecipientRepository`) with a Mongo implementation
  (`MongoRecipientRepository`). These interfaces are introduced in the DIP milestone, not before (see Section 5).
- Services receive their dependencies through constructor parameters. All wiring happens by hand in
  each module's `index.ts`; **no DI library**.
- **No `any`.** Use `unknown` and narrow it.
- No clever generics or abstractions that I can't explain in an interview.

---

## 5. SOLID milestones (before → after, with git tags)

These are **milestones**, separate from the numbered roadmap steps. Each milestone spans several small
roadmap steps. Every "before" and "after" gets its **own commit and its own tag**, and they are never squashed.

### `step0`: Baseline (intentionally simple)

Build recipient CRUD with **all the logic inside the controller on purpose**: validation, database
access and the duplicate-email check. This messy version is the starting point we improve later.

### `step1`: Single Responsibility Principle

Split the fat controller into four parts: a Zod validation middleware, a thin controller, a service
and a repository. Also add the shared `errorHandler`, `ApiError` and `asyncHandler` utilities.

### `step2`: Dependency Inversion Principle

Create a `RecipientRepository` interface and a `MongoRecipientRepository` class that implements it.
Change `RecipientService` so it depends on the interface instead of Mongoose. Then write unit tests
using an `InMemoryRecipientRepository` fake. The tests check that a duplicate email throws an error,
that soft delete works, and that pagination works.

### `step3a` and `step3b`: Open/Closed Principle

- **Before (`step3a`):** Build bulk import with an `if/else` or `switch` on the file type inside
  `import.service.ts`. Every new format means editing the service.
- **After (`step3b`):** Define an `Importer` interface:

  ```ts
  interface Importer {
    parse(buffer: Buffer): Promise<ImportResult>;
  }
  ```

  Write one class per file format and register them in a `Record<FileType, Importer>`. Then add a
  `JsonImporter` **without editing `import.service.ts`**. This proves the service is open for
  extension but closed for modification.

### `step4a` and `step4b`: Liskov Substitution Principle

- **Before (`step4a`):** Write a bad `ExcelImporter` that returns a different shape, or throws an
  error on bad rows, and hide this behind a type cast. Show how it breaks the import service at runtime.
- **After (`step4b`):** Every importer follows the same contract and never throws for row-level errors:

  ```ts
  type ImportResult = {
    valid: RecipientInput[];
    errors: { row: number; message: string }[];
  };
  ```

  Valid rows are saved with `insertMany`. The UI shows a message such as
  "X imported, Y failed (row N: reason)".

### `step5`: Pluggable channels (Open/Closed and Liskov)

Define a `MessageSender` interface:

```ts
interface MessageSender {
  channel: Channel;
  send(to: Recipient, message: string): Promise<SendResult>;
}
```

Add mock `EmailSender` and `SmsSender` classes. The channel service picks the right sender from a
registry and saves a delivery log for every send.

### `step6a` and `step6b`: Interface Segregation Principle

- **Before (`step6a`):** `channel.service` depends on a large `IRecipientService` interface with
  more than 10 methods, even though it only needs to check consent.
- **After (`step6b`):** Replace it with small interfaces, so each consumer depends only on what it uses:

  ```ts
  interface ConsentChecker {
    isOptedIn(id: string, channel: Channel): Promise<boolean>;
  }
  interface RoleReader {
    getUserRole(id: string): Promise<Role>;
  }
  ```

  Show how much smaller the fakes in the tests become.

### `step7`: Final integration

Add a seed script that creates an admin user, a viewer user and sample recipients. Optionally,
wrap the bulk import in a MongoDB transaction. Transactions need a replica set, so either document
how to run one or skip this with a clear note. Finish with the production-readiness work.

Each milestone must document: the exact files involved, what was wrong before, the improved code,
the relevant tests, the `git diff <before> <after>` command and an interview explanation.

**Why TypeScript alone is not enough (LSP):** TypeScript checks the *shape* of an object. LSP is also
about *behavior*: thrown exceptions, side effects and return semantics. The handbook must explain this.

**Order constraint:** The `step0` baseline belongs to the **recipient** module. Authentication comes
earlier in the roadmap, so the handbook must decide how to build auth without introducing
repositories, interfaces or DI *before* the problem they solve has been shown. For example,
build auth simply first and refactor it alongside recipients later. State the chosen approach explicitly.

---

## 6. Development phases

Organize the roadmap roughly as follows. Adjust, split or reorder phases if that helps learning,
but **never** at the cost of the small-step approach.

1. Requirements and application workflow
2. Git and project initialization, frontend setup
3. Login page UI
4. Login form validation and behavior
5. Backend initialization and MongoDB connection
6. User model and authentication API
7. Frontend/backend authentication integration
8. JWT middleware, protected routes, logout
9. Dashboard and application layout
10. Recipient creation UI
11. Recipient creation API (fat controller, which becomes the `step0` baseline)
12. Recipient creation integration
13. Recipient listing UI
14. Recipient listing API
15. Pagination
16. Search and debouncing
17. Filtering
18. Recipient details
19. Recipient editing
20. Soft deletion, then tag `step0`
21. SRP refactor, tag `step1`
22. DIP refactor and unit tests, tag `step2`
23. Bulk import and OCP, tags `step3a` and `step3b`
24. LSP refactor, tags `step4a` and `step4b`
25. Email and SMS channels
26. Delivery logs, tag `step5`
27. Roles and permissions
28. Consent management and ISP, tags `step6a` and `step6b`
29. Integration and end-to-end tests
30. Seed data, security, optimization, deployment readiness, tag `step7`

---

## 7. Step granularity (the most important rule)

**Too broad:** "Implement authentication", "Implement search", "Implement file upload".

**Right size:** one small, independently understandable change that leaves the app working.
Example for authentication:

<details>
<summary>Example: authentication broken into small steps (illustrative only)</summary>

**Phase A: Login UI**
1. Understand the login functionality and user flow
2. Create the React + Vite + TypeScript project
3. Configure Tailwind CSS
4. Create the initial folder structure
5. Create a reusable application layout
6. Build the Login page UI
7. Create the email and password inputs
8. Add show/hide password
9. Add required-field validation
10. Add email format validation
11. Add password rules validation
12. Display field-level validation messages
13. Handle loading, disabled-button and submitting states
14. Add success and error UI states using mock data
15. Write login form tests
16. Refactor the Login component and validation logic

**Phase B: Backend foundation**

17. Understand the backend request-response lifecycle
18. Initialize Node + Express + TypeScript
19. Configure strict mode
20. Create the backend folder structure
21. Create the Express server
22. Add a health-check API
23. Configure environment variables
24. Add Zod environment validation
25. Configure the MongoDB connection
26. Add centralized error handling
27. Test with Postman
28. Refactor and verify the foundation

**Phase C: Authentication backend and integration**

29. Understand the User model
30. Create the User model
31. Write the auth Zod schemas
32. Add a data-access layer for users
33. Hash passwords with bcrypt
34. Write the login service
35. Generate JWTs
36. Write the login controller
37. Add the auth routes
38. Connect the frontend through Axios
39. Handle invalid credentials
40. Handle loading and success states
41. Write the auth middleware
42. Understand JWT verification
43. Protect a test route
44. Manage auth state in React
45. Add protected routes
46. Add logout
47. Test the full login and logout flow
48. Write backend unit and integration tests
49. Write frontend auth tests
50. Refactor with SRP and DIP
</details>

Apply this level of detail to **every** feature in the project.

---

## 8. Template for every step

Every step in `DEVELOPMENT_ROADMAP.md` uses this structure. Omit a section only when it is genuinely
irrelevant (for example, no frontend section for a backend-only step), and say that it was omitted.

**Step X: Title**

- **A. What are we building?** Explained in plain English.
- **B. Why?** Its role in the overall application.
- **C. Concepts to understand first.** Brief explanations of anything unfamiliar.
- **D. Expected functionality.** Normal scenarios, invalid input and edge cases.
- **E. Frontend instructions.** The page or component, UI elements, state, events, validation, API calls,
  loading, error, empty and success states, and suitable Tailwind layout patterns.
- **F. Backend instructions.** The HTTP method and URL, params and body, response shape, validation rules,
  DB interaction, error cases, and auth and role requirements.
- **G. Data flow.** The end-to-end path, for example: *User clicks Login → React submit handler → client
  validation → Axios POST → Express → validate middleware → controller → service → repository →
  MongoDB → password check → JWT → response → React auth state → navigate to dashboard*.
  Add a Mermaid diagram when the flow is complex.
- **H. Files to create or modify.** Paths, each with its responsibility.
- **I. Implementation prompt for Claude.** A copy-ready prompt that tells Claude to:
  inspect the existing codebase first; follow the established structure and naming; respect completed
  steps; implement **only** this step; use strict TypeScript with no `any`; add no unnecessary
  dependencies; write beginner-friendly code; handle the relevant errors; avoid future features; list the
  files changed and explain them; and include tests if testing is part of this step.
- **J. Manual testing.** Exact click-through instructions for the UI, and Postman request examples
  (method, URL, headers, body and expected response) for APIs.
- **K. Automated testing.** What to test, the test cases, the tool, what to mock or fake, and the expected results.
- **L. Refactoring.** Code smells to look for, and a copy-ready refactoring prompt that preserves
  behavior, avoids unrelated changes, improves readability and separation, removes duplication,
  follows the project architecture and adds no needless abstractions.
- **M. SOLID connection.** If a principle applies, show the problematic **before** code and the improved
  **after** code. If none applies, say so; don't force it.
- **N. Completion checklist.** Markdown checkboxes.
- **O. Interview preparation.** Two or three questions, a simple explanation, an example from this
  project, and a short spoken answer.
- **P. Git.** The commit message and exact commands, plus a tag where it's a milestone.

Also include **common mistakes** and **debugging tips** wherever they are relevant.

---

## 9. Frontend must be learned properly, not bolted on

Frontend work is not an afterthought to the backend. For every frontend feature, cover: layout,
reusable components, form inputs, local state, controlled components, client validation, events,
loading, error and empty states, API integration, TypeScript types, refactoring and tests.

Teach these in practice where they fit: `useState`, `useEffect`, `useMemo`, `useCallback`,
custom hooks, the Context API, React Router, protected routes, Axios interceptors, debouncing,
search, pagination, filtering and reusable form components.

**Pattern:** build the UI with mock data first, then introduce the real backend step by step.
For example, search becomes:

1. Add the search input UI
2. Store the value in state
3. Filter mock data locally
4. Understand local search versus server-side search
5. Add debouncing
6. Extract a reusable `useDebounce` hook
7. Connect to the backend
8. Implement server-side search
9. Add tests
10. Refactor

---

## 10. Backend must be learned properly

Teach the real lifecycle, explaining **why each layer exists and when it pays off**:

```
Client → Express middleware → Route → Validation → Controller → Service → Repository → Mongoose → MongoDB → Response
```

Cover: middleware, routing, controllers, services, the repository pattern, dependency injection,
interfaces, Mongoose schemas and models, Zod, error handling, JWT, bcrypt, role-based authorization,
pagination, filtering, search, file uploads, CSV and Excel parsing, transactions, and unit and integration tests.

---

## 11. Git workflow

- Start with `git init`, plus `.gitignore` and `.env.example` (never real secrets).
- **One commit per meaningful step**, with descriptive messages.
- Separate commits **and tags** for every SOLID before and after (Section 5).
- Never squash or rewrite the before and after commits, because I study them with `git diff step3a step3b`.
- Give the exact commands at every step.

---

## 12. Quality gates for every step

- `tsc --noEmit` passes for the parts touched.
- Existing tests still pass, and new tests for the step pass.
- The application is left in a working state whenever reasonably possible.
- The handbook gives the exact commands to run and verify (dev, build, test, lint, seed).

---

## 13. Documentation deliverables

Place these in `docs/`, except `README.md`, which stays at the root once the code exists. It covers
setup, environment variables, scripts (dev, build, test, lint, seed) and a folder diagram.

1. **`DEVELOPMENT_ROADMAP.md`** is the main and most important document. It contains every step
   in the Section 8 format, including the implementation prompts, refactoring prompts, testing
   instructions and checklists.

2. **`PROJECT_ARCHITECTURE.md`** explains the overall architecture and folder structure. It covers
   the frontend and backend architecture, module boundaries, how the frontend talks to the API,
   database relationships, dependency injection and the SOLID decisions.

3. **`SOLID_NOTES.md`** covers each principle separately. For each one, it describes the problem in
   the *before* tag (with file names), what changed, the TypeScript interfaces involved, and the
   benefit. It ends with a 30–40 second interview answer in first person and the `git diff` command
   to see the change.

4. **`TYPESCRIPT_NOTES.md`** explains the TypeScript concepts used in the project, with examples
   from the code: interfaces versus types, strict mode, generics such as `Paginated<T>`, Zod and
   `z.infer`, declaration merging for `req.user`, `unknown` versus `any`, dependency injection
   through interfaces, and type-safe API responses.

5. **`TESTING_GUIDE.md`** explains unit testing, integration testing and frontend component testing.
   It covers fakes versus mocks, in-memory repositories, API tests with Supertest, test naming, the
   Arrange-Act-Assert pattern, and what to test after each feature.

6. **`PRACTICE_TASKS.md`** lists 10 exercises for me to do myself. **Do not implement them.**
   Examples: a WhatsAppSender, an XmlImporter, a `manager` role, status filtering, retrying failed
   deliveries, a `useDebounce` hook, sorting, export, a new notification channel and extra consent
   rules. Each exercise says which SOLID principle or React/Node concept it practices.

7. **`INTERVIEW_PREPARATION.md`** contains interview questions on MERN architecture, React, Node,
   Express, MongoDB and Mongoose, TypeScript, REST, authentication and JWT, SOLID, design patterns,
   testing, performance and security. **The answers must refer to this project**, not to textbook
   definitions.

8. **`PROGRESS_TRACKER.md`** has one entry per step, with checkboxes for: implemented, refactored,
   tested, understood, and committed or tagged.

---

## 14. Teaching rules (mandatory)

1. Never implement the whole application at once.
2. Never merge unrelated frontend and backend tasks into one giant step.
3. Teach a frontend feature before its backend counterpart when that makes the sequence clearer.
4. Build with mock data first, then integrate the real API gradually.
5. Always explain how data moves through the frontend, API, service, repository and database.
6. Test throughout development, not only at the end.
7. Refactor after meaningful milestones.
8. Keep the code simple enough to explain in an interview, and avoid unnecessary patterns.
9. **Never introduce an abstraction before showing the problem it solves.**
10. Use TypeScript interfaces to make DIP and ISP visible. No `any`.
11. Clearly separate **what I implement** from **what Claude explains**.
12. Don't repeat the full project setup in every step.
13. Don't silently skip a step because it seems obvious, and don't assume I already know something just because I'm a MERN developer.
14. Teach the reasoning, not just the code.
15. Comment code only where a design (SOLID) decision is made.

---

## 15. How I will use the handbook

I'll work through it over about a week, possibly longer. In each session I'll say things like:

- "Let's start Step 1." Help me implement **only** Step 1.
- "Now help me refactor Step 1."
- "Help me test Step 1."

We move forward only after I've finished and understood the current step. When I come back later,
read `docs/PROGRESS_TRACKER.md` and `docs/DEVELOPMENT_ROADMAP.md`, **inspect the existing code**, and
continue from where I stopped.

---

## 16. Final instruction: generate the documentation files only

Read and analyze this whole brief, all 16 sections, before writing anything. The project has
**not** started yet. This stage is only about planning and documentation.

### A. Generate these eight Markdown files

1. `docs/DEVELOPMENT_ROADMAP.md`
2. `docs/PROJECT_ARCHITECTURE.md`
3. `docs/SOLID_NOTES.md`
4. `docs/TYPESCRIPT_NOTES.md`
5. `docs/TESTING_GUIDE.md`
6. `docs/PRACTICE_TASKS.md`
7. `docs/INTERVIEW_PREPARATION.md`
8. `docs/PROGRESS_TRACKER.md`

Each one must be a complete Markdown document, not a summary, outline or list of suggestions.

### B. Requirements for the documents

- `DEVELOPMENT_ROADMAP.md` is the most detailed document.
- Every development step follows the structure in Section 8.
- Each step has a separate implementation prompt and refactoring prompt.
- Each step has manual and automated testing instructions.
- SOLID examples cover both the frontend and the backend.
- Git commands and milestone tags are included.
- All the documents are consistent with each other: the same file names, step numbers and tags.
- The roadmap covers the whole project, from an empty folder to production readiness.
- Every necessary small step is included. Do not leave steps out to make the document shorter.

### C. If you have filesystem access

Create a `docs/` folder and write all eight files into it with their full content. Then check that
all eight files exist, and that the documents refer to the correct file names and roadmap step numbers.

### D. If you do not have filesystem access

Show each document separately in the response. Use its exact file name as a heading and put its
full Markdown content in a copyable code block. Do not claim that files were created if they were not.

### E. Not allowed at this stage

Do not run `git init`, create the React or Express application, install packages, write any source
code, create database models, implement APIs, start any development step, or write the
application's `README.md`.

### F. Final check and summary

After generating the documents, give me a summary with:

- the names of all eight generated files
- the total number of development phases
- the total number of individual steps
- which step each SOLID milestone and git tag belongs to
- confirmation that frontend SOLID is covered
- confirmation that backend SOLID is covered
- confirmation that testing is included throughout the roadmap
- any assumptions or decisions that are still open

**This is a request for documentation, not development.** Stop once all eight files have been
generated and checked.
