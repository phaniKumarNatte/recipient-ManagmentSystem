# Practice Tasks: Recipient Management System

These are 10 exercises for **you** to do on your own after you finish the roadmap (or after the
prerequisite steps of each task). They are **not implemented** in the roadmap, and this document gives
hints, not solutions.

Each task practices a SOLID principle or a React/Node concept you already met in the project. Doing
them is the best proof that the architecture works: if the design is good, each task should feel like
"adding a piece", not "rewriting the app".

---

## How to work on a task

1. Create a branch for the task, so `main` and the milestone tags stay clean:

   ```bash
   git checkout -b practice/01-whatsapp-sender
   ```

2. Read the task fully, including the acceptance criteria and self-review questions.
3. Write the tests first, or right after the first working version. Never at the very end.
4. Keep the quality gates from the roadmap: `npm run typecheck`, `npm run lint` and `npm test` pass in
   both `backend/` and `frontend/`.
5. Commit in small steps with Conventional Commits, for example
   `feat(channel): add WhatsAppSender mock (practice 1)`.
6. When you are done, answer the self-review questions out loud, as if in an interview.
7. Compare your diff with the matching milestone diff, for example
   `git diff main practice/01-whatsapp-sender` next to `git diff step2 step5 -- backend/src/modules/channel`.

You can ask Claude for help with a prompt like:

```text
I am working on Practice Task N of docs/PRACTICE_TASKS.md. Inspect the existing codebase first.
Do not write the solution for me. Review my plan / my code, point out problems, and give me hints.
TypeScript strict, no `any`.
```

---

## Difficulty levels and suggested order

Difficulty uses three levels: **Easy**, **Medium**, **Hard**.

Suggested order (easiest first, each builds confidence for the next):

1. Task 6 — `useThrottle` hook (Easy)
2. Task 7 — Sorting the recipient list (Easy–Medium)
3. Task 4 — Recipient status filter for admins (Medium)
4. Task 1 — WhatsAppSender (Easy–Medium)
5. Task 2 — XmlImporter (Medium)
6. Task 3 — `manager` role (Medium)
7. Task 8 — CSV export of recipients (Medium)
8. Task 10 — Additional consent rules (Medium–Hard)
9. Task 5 — Retry failed deliveries (Hard)
10. Task 9 — New notification channel end to end (Hard)

The numbering below follows the topic order of the brief, not the suggested order.

---

## Task 1: WhatsAppSender

**Difficulty:** Easy–Medium

### Goal

Add a mock `WhatsAppSender` that sends messages to a recipient's phone number, using the existing
`MessageSender` interface, without changing how `channel.service.ts` works.

### Why it is useful

It proves that the senders registry from Phase 25 is really open for extension. It is also a very
common interview follow-up: "How would you add WhatsApp?"

### Concepts and SOLID principles practiced

- **OCP**: new behavior through a new class and a registry entry
- **LSP**: the new sender must honor the `SendResult` contract (never throw for bad data)
- TypeScript union types (`Channel`) and exhaustive `Record<Channel, MessageSender>`
- Zod enum validation on `POST /api/messages/send`

### Prerequisites

- Steps 195–199 (sender interface, Email/Sms senders, registry, send endpoint)
- Steps 202 and 204 (sender tests, delivery logs)
- Step 221 (consent with `ConsentChecker`), because a new channel affects consent

### Acceptance criteria

- [ ] `Channel` includes `"whatsapp"`, and the build fails until the registry has a WhatsApp entry
- [ ] `senders/whatsapp.sender.ts` exports `WhatsAppSender implements MessageSender`
- [ ] A recipient without a phone gets `{ status: "failed", error: ... }`, never an exception
- [ ] A successful send returns `{ status: "sent", messageId }` and logs to the console
- [ ] `POST /api/messages/send` accepts `channel: "whatsapp"` and rejects unknown channels with 400
- [ ] Each attempt creates a `DeliveryLog` with `channel: "whatsapp"`
- [ ] `channel.service.ts` is **not modified**
- [ ] The SendMessage page shows a WhatsApp option
- [ ] All existing tests still pass

### Hints

- Start from `sms.sender.ts`. WhatsApp also uses the phone number.
- Search for every place that lists channels: the Zod enum, the Mongoose enums on `DeliveryLog` and
  `Consent`, the frontend `message.types.ts` and `consent.types.ts`. TypeScript will find many of them
  for you once the `Channel` union changes.
- Decide what consent means: is WhatsApp consent separate from SMS consent? Write the decision down.
- Think about the "160-character segment" note from Step 197. Does it apply to WhatsApp?

### Files you will probably touch

- `backend/src/modules/channel/senders/sender.interface.ts` (modify)
- `backend/src/modules/channel/senders/whatsapp.sender.ts` (new)
- `backend/src/modules/channel/index.ts` (modify: registry)
- the send validation schema in the channel module (modify)
- `backend/src/modules/delivery/delivery.model.ts` and `consent/consent.model.ts` (modify enums)
- `frontend/src/types/message.types.ts`, `frontend/src/pages/SendMessagePage.tsx` (modify)

### Tests to write

- `it("returns failed instead of throwing when the phone is missing")`
- `it("returns sent with a messageId for a valid phone")`
- Run the sender against the same expectations as the SMS sender (consider a shared sender contract suite)
- Integration: `it("POST /api/messages/send with whatsapp logs a delivery per recipient")`

### Stretch goals

- Write a shared `describeSenderContract()` suite, like the importer contract suite from Step 192, and
  run it against all three senders.
- Add a WhatsApp consent toggle on the RecipientDetails page.

### Self-review questions

- How many existing files did you modify, and was each change necessary?
- Did `channel.service.ts` change? If yes, why, and what does that say about the design?
- What would happen if `WhatsAppSender` threw an error for one recipient in a batch of 50?
- How does TypeScript help you not forget a place where channels are listed?

---

## Task 2: XmlImporter

**Difficulty:** Medium

### Goal

Support importing recipients from an XML file by adding an `XmlImporter` that honors the `Importer`
contract.

### Why it is useful

It repeats the `step3b` OCP lesson with a format that is harder to parse, and it tests whether your
LSP contract suite (Step 192) is really reusable.

### Concepts and SOLID principles practiced

- **OCP**: add `XmlImporter` without editing `import.service.ts`
- **LSP**: pass the shared importer contract suite unchanged
- Parsing untrusted input, narrowing `unknown`
- Choosing (and justifying) a new dependency

### Prerequisites

- Steps 175–180 (upload, parsing, row validation, saving)
- Steps 186–189 (`Importer`, registry, `JsonImporter`)
- Steps 192–193 (contract and contract tests)

### Acceptance criteria

- [ ] `FileType` includes `"xml"` and the registry has an `XmlImporter`
- [ ] `upload.ts` accepts XML files (`.xml`, `application/xml`, `text/xml`) and still returns 415 for others
- [ ] A valid file such as `<recipients><recipient><name>…</name><email>…</email></recipient></recipients>` imports correctly
- [ ] Bad rows produce row errors with numbers the user understands (decide: the n-th `<recipient>` element)
- [ ] A malformed XML document rejects with 400, not 500
- [ ] Tags can be given as repeated `<tag>` elements
- [ ] The shared importer contract suite passes for `XmlImporter`
- [ ] `import.service.ts` is **not modified**
- [ ] The Import page accepts `.xml`

### Hints

- You need an XML parser library. Compare one or two options, then write two sentences in your commit
  message justifying the choice (the project avoids unnecessary dependencies).
- Parsers often return a single object when there is one element and an array when there are many.
  Normalize to an array before validating.
- Treat parser output as `unknown` and narrow it before using it. Reuse the same row validation helper
  as the other importers.
- XML can be dangerous (entity expansion attacks). Check that the parser does not resolve external
  entities.

### Files you will probably touch

- `backend/src/modules/import/importers/importer.interface.ts` (modify `FileType`)
- `backend/src/modules/import/importers/xml.importer.ts` (new)
- `backend/src/modules/import/index.ts` (modify registry)
- `backend/src/shared/middlewares/upload.ts` (modify allowed types)
- `backend/tests/fixtures/` (new XML fixtures)
- `frontend/src/pages/ImportPage.tsx` (modify accepted types)

### Tests to write

- Contract suite: `describeImporterContract("XmlImporter", new XmlImporter(), xmlFixtures)`
- `it("handles a file with a single recipient element")`
- `it("rejects malformed XML with 400")`
- `it("reads repeated tag elements as an array")`
- Integration: `it("POST /api/imports/recipients imports an XML file")`

### Stretch goals

- Detect the file type by content ("magic bytes" or first characters), not only by extension.
- Add a downloadable sample XML file on the Import page.

### Self-review questions

- Which file did you have to change that you did not expect? Is that an OCP weakness?
- Why must the importer not throw for a single bad `<recipient>`?
- How did you protect the server from a malicious XML file?
- Did the contract suite need any change? If yes, was the contract unclear?

---

## Task 3: `manager` role

**Difficulty:** Medium

### Goal

Add a third role, `manager`, who can create and edit recipients and send messages, but cannot delete
recipients or run bulk imports.

### Why it is useful

Real systems rarely have only two roles. This task shows whether your RBAC design scales, and it is a
good test of the ISP work in Steps 212 and 221.

### Concepts and SOLID principles practiced

- Role-based access control (RBAC), 401 vs 403
- **ISP**: `RoleReader` and `usePermissions().can(action)` keep the change small
- **OCP** (light): permissions as data instead of `if` chains
- Backend and frontend consistency

### Prerequisites

- Steps 209–214 (roles and permissions)
- Step 221 (`RoleReader`)
- Step 50 / Step 229 (seed)

### Acceptance criteria

- [ ] `Role` is `"admin" | "manager" | "viewer"` in the backend and the frontend types
- [ ] The seed creates `manager@example.com` with a documented password
- [ ] Manager: can create, update, send messages; gets 403 on delete and import
- [ ] Viewer and admin behavior is unchanged
- [ ] The UI hides delete and import for managers, and `/import` is protected by `RequireRole`
- [ ] Permission rules live in one place per side (backend and frontend), not spread through components
- [ ] Tests cover every role for every protected route

### Hints

- Look at how `requireRole(roleReader, ...allowed)` is used on each route. Could you list allowed roles
  per route? Or would a permission map (`action → roles`) be clearer?
- In the frontend, `usePermissions` already hides the role from components. Ideally only that hook and
  `RequireRole` change.
- Users who already have a token keep working because the role is read fresh (Step 221). Verify it.
- Think about who can change consent. Write the decision down.

### Files you will probably touch

- `backend/src/modules/auth/auth.model.ts`, `auth.types.ts` (modify role enum)
- `backend/src/shared/middlewares/roleCheck.ts` (maybe)
- route files of recipient, import, channel, consent (modify allowed roles)
- `backend/scripts/seed.ts` (modify)
- `frontend/src/types/auth.types.ts`, `frontend/src/hooks/usePermissions.ts`, `frontend/src/routes/RequireRole.tsx`

### Tests to write

- `it("returns 403 when a manager deletes a recipient")`
- `it("returns 201 when a manager creates a recipient")`
- `it("returns 403 when a manager imports a file")`
- frontend: `it("usePermissions lets a manager update but not delete")`
- `it("hides the delete button for a manager")`

### Stretch goals

- Write a permission matrix test that loops over every role and every protected route.
- Add an admin-only endpoint to change a user's role, and prove the change takes effect without re-login.

### Self-review questions

- How many components changed? If more than a few, what leaked?
- Why is hiding a button in the UI not enough?
- What is the difference between 401 and 403 in your tests?
- Is the role in the JWT still needed? What is it used for now?

---

## Task 4: Recipient status filter (active / deleted) for admins

**Difficulty:** Medium

### Goal

Let admins filter the recipient list by status: `active` (default), `deleted`, or `all`. Viewers can
only see active recipients. Optionally, let admins restore a soft-deleted recipient.

### Why it is useful

Soft delete keeps data, but right now nobody can see it. This task practices query validation,
authorization on query parameters, and indexes.

### Concepts and SOLID principles practiced

- Query parameter validation with Zod (enums, defaults)
- Authorization that depends on input, not only on the route
- **SRP**: the rule belongs in the service, the query in the repository
- URL state on the frontend (`useSearchParams`)
- Index design (`{ isDeleted, createdAt }` from Step 232)

### Prerequisites

- Steps 124–125, 139, 141 (validation, pagination, filters, URL state)
- Steps 151–152 (soft delete)
- Steps 210–212 (roles)

### Acceptance criteria

- [ ] `GET /api/recipients?status=active|deleted|all` works; default is `active`
- [ ] An invalid status returns 400 `VALIDATION_ERROR`
- [ ] A viewer asking for `deleted` or `all` gets 403 (or decide and document: silently `active`)
- [ ] Search, tag, date filters and pagination still work together with status
- [ ] The UI shows a status select only to admins and keeps it in the URL
- [ ] Deleted recipients are visibly marked (for example a "Deleted" badge and `deletedAt`)
- [ ] `GET /api/recipients/:id` behavior for deleted records is documented and tested

### Hints

- The repository already filters by `isDeleted`. Turn that into a parameter instead of a hard-coded value.
- The controller knows the user, the service knows the rule. Pass the role (or a boolean such as
  `canSeeDeleted`) into the service instead of reading `req` there.
- Use `explain()` to check that the existing compound index is still used.
- Remember the rule: a soft-deleted recipient still owns its email.

### Files you will probably touch

- `backend/src/modules/recipient/recipient.validation.ts`, `recipient.service.ts`,
  `recipient.repository.ts`, `recipient.controller.ts`
- `backend/tests/fakes/InMemoryRecipientRepository.ts`
- `frontend/src/components/recipients/RecipientFilters.tsx`, `frontend/src/pages/RecipientListPage.tsx`,
  `frontend/src/api/recipients.api.ts`, `frontend/src/types/recipient.types.ts`

### Tests to write

- unit: `it("lists only deleted recipients when status is deleted")`
- unit: `it("throws FORBIDDEN when a viewer asks for deleted recipients")`
- integration: `it("returns 400 for an unknown status")`
- frontend: `it("shows the status filter only for admins")`
- frontend: `it("keeps status in the URL when changing page")`

### Stretch goals

- `PATCH /api/recipients/:id/restore` (admin) that clears `isDeleted` and `deletedAt`.
- Show "deleted by" and "deleted at" in the details page (needs a new field).

### Self-review questions

- Where did you put the "viewers cannot see deleted" rule, and why there?
- Did your in-memory fake need changes? What does that tell you about the interface?
- Does the default (`active`) keep old clients working?
- Is filtering by status a 403 case or a "silently ignore" case? Defend your choice.

---

## Task 5: Retry failed deliveries

**Difficulty:** Hard

### Goal

Let an admin retry a failed delivery from the DeliveryLogs page. A retry sends the same message again
on the same channel and records the result.

### Why it is useful

Retries are where real messaging systems get hard: duplicates, consent changes, and partial failures.
It is excellent interview material about idempotency and service design.

### Concepts and SOLID principles practiced

- Service design: where does retry logic live (delivery or channel module)?
- **Idempotency**: retrying twice must not send twice
- **ISP / DIP**: the retry service needs only small interfaces (a delivery reader, a sender registry,
  a consent checker)
- Data modeling: link a retry to its original attempt

### Prerequisites

- Steps 195–208 (senders, channel service, delivery logs)
- Steps 219–221 (consent, `ConsentChecker`)

### Acceptance criteria

- [ ] `POST /api/deliveries/:id/retry` (admin) exists and validates the id (400 / 404)
- [ ] Only `failed` deliveries can be retried; others return 409 (or 400, documented)
- [ ] Consent is checked again; an opted-out recipient gives a `skipped` log
- [ ] A soft-deleted recipient cannot be retried
- [ ] A new `DeliveryLog` is created, linked to the original (for example `retryOf`)
- [ ] Retrying the same failed delivery twice does not send twice (idempotent)
- [ ] The DeliveryLogs page shows a Retry button for failed rows (admin only) and refreshes the row
- [ ] Unit tests use fakes only; no database

### Hints

- Start by drawing the flow. Which module owns it? Avoid importing another module's model.
- Idempotency options: mark the original as "retried" atomically (`findOneAndUpdate` with a condition
  on status), or store a unique `retryOf` index so a second retry fails. Compare them.
- Think about a maximum number of retries.
- Reuse the send logic for one recipient instead of copying it.

### Files you will probably touch

- `backend/src/modules/delivery/delivery.model.ts`, `delivery.repository.ts`, `delivery.service.ts`,
  `delivery.routes.ts`, `delivery.controller.ts`
- `backend/src/modules/channel/channel.service.ts` (maybe: expose a single-send method)
- `backend/tests/fakes/` (a fake delivery repository)
- `frontend/src/api/deliveries.api.ts`, `frontend/src/pages/DeliveryLogsPage.tsx`

### Tests to write

- `it("creates a new log linked to the original when retrying a failed delivery")`
- `it("refuses to retry a sent delivery")`
- `it("logs skipped when the recipient opted out since the first attempt")`
- `it("does not send twice when retry is called twice concurrently")`
- integration: `it("returns 403 for a viewer")`

### Stretch goals

- "Retry all failed" for a filter, with a limit.
- Automatic retries with exponential backoff (only explain the design; a job queue is out of scope).

### Self-review questions

- What does "idempotent" mean in your implementation, exactly?
- What happens if two admins click Retry at the same moment?
- Why check consent again instead of trusting the first attempt?
- Which interfaces does your retry logic depend on, and how small are they?

---

## Task 6: `useThrottle` hook (generalizing `useDebounce`)

**Difficulty:** Easy

### Goal

`useDebounce` already exists (Step 134). Write a `useThrottle` hook (and, if you like,
generalize the debounce into `useDebouncedCallback`) and use it somewhere it makes sense, for example
to limit how often the window resize handler updates the mobile menu state (Step 89), or to throttle a
"Load more" scroll handler.

### Why it is useful

Interviewers love "debounce vs throttle". Writing both, and testing both with fake timers, gives you
a precise answer.

### Concepts and SOLID principles practiced

- Custom hooks, `useRef`, `useEffect` cleanup
- Stale closures and keeping the latest callback in a ref
- Testing with fake timers (`vi.useFakeTimers()`, `vi.advanceTimersByTime()`)
- **SRP**: timing logic lives in a hook, not in components

### Prerequisites

- Steps 133–134 (inline debounce, `useDebounce` and its tests)
- Step 137 (`useCallback` / `useMemo` review)

### Acceptance criteria

- [ ] `frontend/src/hooks/useThrottle.ts` exists, generic over the value or callback type, no `any`
- [ ] The throttled function runs at most once per interval, and the first call runs immediately
  (document whether the last call in a window also runs: "trailing")
- [ ] Timers are cleared on unmount (no state update after unmount)
- [ ] The latest callback is used even if the component re-rendered (no stale closure)
- [ ] Tests use fake timers and do not wait for real time
- [ ] `useDebounce` behavior is unchanged (its tests still pass)

### Hints

- Store the callback in a ref and update it in an effect, so the returned function can be stable.
- Use `renderHook` from React Testing Library.
- If you write `useDebouncedCallback`, check whether `useDebounce` can be built on top of it without
  changing its tests.

### Files you will probably touch

- `frontend/src/hooks/useThrottle.ts` (new), `useThrottle.test.ts` (new)
- optionally `frontend/src/hooks/useDebouncedCallback.ts` (new)
- the component where you use it (for example `frontend/src/layouts/AppLayout.tsx`)

### Tests to write

- `it("calls the callback immediately on the first call")`
- `it("ignores calls inside the interval")`
- `it("allows a call again after the interval")`
- `it("uses the latest callback after a re-render")`
- `it("clears the timer on unmount")`

### Stretch goals

- Add `leading` / `trailing` options with a small, typed options object.
- Add a `cancel()` function to the returned value.

### Self-review questions

- Explain debounce vs throttle with a search box and a scroll listener.
- Why do you need a ref for the callback?
- What would break if you forgot the cleanup?
- Why are fake timers better than real waiting in tests?

---

## Task 7: Sorting the recipient list

**Difficulty:** Easy–Medium

### Goal

Let users sort the recipient list by name, email or creation date, ascending or descending, from the
table header. The sort must work together with search, filters and pagination, and live in the URL.

### Why it is useful

Sorting looks small but touches query validation, safe database queries, indexes and URL state.

### Concepts and SOLID principles practiced

- Query params with an allow-list (`sortBy` enum, `sortOrder` enum), never raw field names
- Indexes and `explain()` (Step 232)
- URL state as a single source of truth (Step 141)
- **OCP**: adding sortable columns through the `Table<T>` column config (Step 114)

### Prerequisites

- Steps 114, 124–125, 132, 139, 141, 232

### Acceptance criteria

- [ ] `GET /api/recipients?sortBy=name|email|createdAt&sortOrder=asc|desc` works; default `createdAt desc`
- [ ] Unknown values return 400 `VALIDATION_ERROR`
- [ ] Sorting is stable across pages (add a tie-breaker such as `_id`)
- [ ] Clicking a header toggles the order and shows an arrow; `aria-sort` is set
- [ ] Sort state is in the URL and survives reload; changing sort resets page to 1
- [ ] `Table<T>` supports sortable columns without recipient-specific code inside it
- [ ] Indexes for the common sorts are checked with `explain()`

### Hints

- Map the validated `sortBy` value to a Mongoose sort object in the repository, not the controller.
- Name sorting may need a case-insensitive collation. Read about collation and its index requirements.
- Add optional `sortable?: boolean` to `Column<T>` and an `onSort` callback to `Table`.

### Files you will probably touch

- `backend/src/modules/recipient/recipient.validation.ts`, `recipient.repository.ts`, `recipient.types.ts`
- `backend/tests/fakes/InMemoryRecipientRepository.ts`
- `frontend/src/components/ui/Table.tsx`, `frontend/src/pages/RecipientListPage.tsx`,
  `frontend/src/hooks/useRecipients.ts`, `frontend/src/api/recipients.api.ts`

### Tests to write

- `it("sorts by name ascending")`
- `it("returns 400 for an unknown sortBy")`
- `it("keeps the same order across pages for equal values")`
- frontend: `it("toggles sort order when clicking the header")`
- frontend: `it("writes sortBy and sortOrder to the URL")`

### Stretch goals

- Multi-column sort (shift+click).
- Sort delivery logs the same way, reusing the `Table` support.

### Self-review questions

- Why must you never pass `req.query.sortBy` directly into `.sort()`?
- Why does pagination need a stable sort?
- Did `Table` change in a way that is reusable, or did you leak recipient logic into it?

---

## Task 8: CSV export of recipients

**Difficulty:** Medium

### Goal

Add `GET /api/recipients/export?format=csv` that downloads the recipients matching the current search
and filters as a CSV file, plus an "Export" button on the list page.

### Why it is useful

Export is the mirror image of import. It practices response headers, streaming large data and the
same OCP idea as importers, in the other direction.

### Concepts and SOLID principles practiced

- **OCP**: an `Exporter` interface and a registry (`csv` now, `xlsx` or `json` later)
- **SRP**: the exporter formats rows; the service selects data; the controller sets headers
- Node streams and backpressure, Mongoose cursors
- HTTP headers: `Content-Type`, `Content-Disposition`
- CSV escaping (commas, quotes, new lines) and CSV formula injection

### Prerequisites

- Steps 132, 139 (search and filters)
- Steps 186–189 (importer registry, as a model)
- Steps 172, 182 (frontend API modules, file handling)

### Acceptance criteria

- [ ] An `Exporter` interface exists with a `contentType`, a `fileExtension` and a method that writes rows
- [ ] `CsvExporter` writes a header row and one row per recipient (name, email, phone, tags, createdAt)
- [ ] Values with commas, quotes or new lines are escaped correctly
- [ ] Values starting with `=`, `+`, `-` or `@` are neutralized (formula injection)
- [ ] The response has `Content-Type: text/csv` and `Content-Disposition: attachment; filename="recipients-YYYY-MM-DD.csv"`
- [ ] The same search and filters as the list are applied; soft-deleted recipients are excluded
- [ ] Large exports do not load everything into memory at once
- [ ] An unknown `format` returns 400
- [ ] The frontend downloads the file through the API module (with the auth header), not a plain link

### Hints

- A plain `<a href>` does not send the `Authorization` header. Fetch with axios using
  `responseType: "blob"`, then create an object URL.
- Look at Mongoose `.cursor()` and Node's `pipeline` from `stream/promises`.
- Reuse the list query validation, minus pagination.
- Think about the importer/exporter round trip: can a file you export be imported again?

### Files you will probably touch

- `backend/src/modules/recipient/exporters/exporter.interface.ts`, `csv.exporter.ts` (new)
- `backend/src/modules/recipient/recipient.routes.ts`, `recipient.controller.ts`, `recipient.service.ts`,
  `recipient.repository.ts`
- `frontend/src/api/recipients.api.ts`, `frontend/src/pages/RecipientListPage.tsx`

### Tests to write

- unit: `it("escapes commas and quotes")`
- unit: `it("prefixes values that start with = to prevent formula injection")`
- integration: `it("sets Content-Type and Content-Disposition headers")`
- integration: `it("applies the search filter to the export")`
- integration: `it("returns 400 for an unknown format")`
- frontend: `it("calls the export API with the current filters")`

### Stretch goals

- Add `JsonExporter` without editing the export service (OCP proof).
- Export round trip test: export, then import the file, and compare.

### Self-review questions

- Why stream instead of building one big string?
- What is CSV formula injection, and who is the victim?
- Where does the route go so `/export` is not treated as an `:id`?
- Who can export: viewers too? Justify it.

---

## Task 9: New notification channel end to end (push notifications)

**Difficulty:** Hard

### Goal

Add a mock **push** channel through the whole stack: model, consent, sender, registry, validation,
delivery logs, filters, and every UI that shows channels.

### Why it is useful

Task 1 adds a sender. This task checks every place a channel appears, including data that does not
exist yet (a device token). It shows how far a "small" change really reaches.

### Concepts and SOLID principles practiced

- **OCP / LSP**: a new `MessageSender` honoring the contract
- **ISP**: the push sender may need a device lookup; give it a small interface
- Data modeling (where does a device token live?)
- Consistent enums across backend, frontend and database
- End-to-end testing of a cross-cutting change

### Prerequisites

- Task 1 recommended first
- Steps 195–208, 215–221, 206–207

### Acceptance criteria

- [ ] `Channel` includes `"push"` on both sides; Zod, Mongoose and frontend types agree
- [ ] A recipient can have an optional `pushToken` (or a separate device model; justify your choice)
- [ ] `PushSender` returns `failed` (not an exception) when there is no token
- [ ] `GET /api/recipients/:id/consents` returns `{ email, sms, push }`; `PUT .../consents/push` works
- [ ] Consent rules apply to push (opt-out model)
- [ ] Delivery logs can be filtered by `channel=push`
- [ ] SendMessage page, ConsentToggles, DeliveryLogs filters and DeliveryHistory all show push
- [ ] `channel.service.ts` is not modified
- [ ] Postman collection updated

### Hints

- Make a checklist by searching for `"sms"` in both `backend/src` and `frontend/src`.
- Consider deriving lists from one constant, for example `export const CHANNELS = ["email", "sms", "push"] as const`
  and `type Channel = (typeof CHANNELS)[number]`, then using it in Zod (`z.enum(CHANNELS)`) and Mongoose.
- If `PushSender` needs to look up a token, inject a small `PushTokenReader` interface instead of the
  whole recipient service (remember `step6a`).

### Files you will probably touch

- channel senders, interface and `index.ts`
- consent model, repository, checker, routes and validation
- delivery model and list validation
- recipient model and types (token)
- frontend types, `SendMessagePage.tsx`, `ConsentToggles.tsx`, `DeliveryLogsPage.tsx`, `DeliveryHistory.tsx`
- `postman/RecipientManagement.postman_collection.json`

### Tests to write

- sender contract suite for `PushSender`
- `it("returns failed when the recipient has no push token")`
- `it("skips push for a recipient who opted out of push only")`
- integration: `it("GET consents includes push")`
- frontend: `it("shows a push toggle on the details page")`

### Stretch goals

- Let a single send request target several channels at once.
- A "preferred channel" per recipient.

### Self-review questions

- How many files changed? Which changes were forced by TypeScript and which did you find by searching?
- Did the single `CHANNELS` constant help? Where could it not be used?
- Which parts of the design made this easy, and which made it hard?

---

## Task 10: Additional consent rules (quiet hours or global unsubscribe)

**Difficulty:** Medium–Hard

### Goal

Add a new consent rule without changing `channel.service.ts`. Choose one (or both):

- **Global unsubscribe**: a recipient flagged `unsubscribedAll` receives nothing on any channel.
- **Quiet hours**: no SMS between 21:00 and 08:00 (server time or a recipient time zone).

### Why it is useful

It shows the real power of the `ConsentChecker` interface from `step6b`: new rules become new
implementations or a composition of checkers, while the consumer stays the same.

### Concepts and SOLID principles practiced

- **ISP**: the channel service still depends only on `ConsentChecker.isOptedIn`
- **OCP**: a composite checker (all rules must allow) instead of editing the existing checker
- **DIP**: inject a clock (`now: () => Date`) so time-based rules are testable
- Designing reasons: returning *why* a message was skipped

### Prerequisites

- Steps 215–221
- Step 204 (delivery logs with `skipped`)

### Acceptance criteria

- [ ] The new rule is a new class implementing `ConsentChecker`
- [ ] A composite checker combines the existing per-channel checker and the new rule
- [ ] `channel.service.ts` is not modified; only the wiring in `index.ts` changes
- [ ] Skipped deliveries record a clear reason (for example "quiet hours" vs "opted out of sms")
- [ ] Time-based logic is tested with an injected clock, never the real time
- [ ] The admin can see and change the new setting in the UI (for global unsubscribe)
- [ ] `FakeConsentChecker` still works for existing tests

### Hints

- A composite is a class that holds a list of `ConsentChecker`s and returns `true` only if every one
  returns `true`.
- A boolean loses the reason. Think about whether to extend the interface (for example
  `check(): Promise<{ allowed: true } | { allowed: false; reason: string }>`) and what that costs every
  implementation and fake. That is an ISP trade-off worth discussing.
- Time zones are hard. Start with server time and document the limitation.

### Files you will probably touch

- `backend/src/modules/consent/consent.checker.ts` (or new files next to it)
- `backend/src/modules/consent/index.ts` (wiring)
- consent model or recipient model (new flag)
- `backend/tests/fakes/FakeConsentChecker.ts` (maybe)
- `frontend/src/components/recipients/ConsentToggles.tsx`

### Tests to write

- `it("blocks sms at 22:00 and allows it at 09:00")` (injected clock)
- `it("blocks every channel when the recipient unsubscribed from all")`
- `it("composite allows only when every checker allows")`
- `it("records the quiet-hours reason in the delivery log")`

### Stretch goals

- Per-recipient time zones.
- A preview on the SendMessage page: "3 of 20 recipients will be skipped".

### Self-review questions

- Did the channel service change? If not, which design decision made that possible?
- Is a composite better than adding an `if` in the existing checker? When would the `if` be fine?
- How did you test time without waiting or depending on the real clock?
- Would changing the interface to return a reason break ISP or LSP for existing implementations?

---

## Bonus ideas (no details)

Once the 10 tasks are done, try these on your own:

- Public registration (`POST /api/auth/register`) with stronger password rules than login
- Refresh tokens (short access token + rotating refresh token in an httpOnly cookie)
- Playwright end-to-end tests for login, create recipient, import and send
- The soft-deleted email re-use rule: allow re-creating a recipient whose email belongs only to a
  soft-deleted record (think about the unique index, a partial index, and restore vs re-create)
