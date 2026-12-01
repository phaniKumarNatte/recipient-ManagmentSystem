# Progress Tracker

Use this file to track where you are in `docs/DEVELOPMENT_ROADMAP.md`. Tick each box as you finish it.
When you come back after a break, the first unticked box tells you, and Claude, where to continue.

## What each checkbox means

- **Implemented:** the code for the step is written, and its manual test (section J) works.
- **Refactored:** you went through the refactoring section (L) and made the code clean.
- **Tested:** the automated tests from section K pass. For steps with no code, tick it once you have checked the expected outcome.
- **Understood:** you can explain the step and answer its interview questions (section O) out loud, without notes.
- **Committed / tagged:** the git commands from section P have been run. Milestone steps also need their tag.

Steps that only explain a concept have no code. For those, tick **Implemented**, **Refactored** and **Tested** once you have done the step's exercise, such as notes or a diagram.

## Current position

- Current step: Step 1
- Last session date: _not started_
- Notes for next session: _none_

## Milestone tags

- [ ] `step0` created at Step 156
- [ ] `step1` created at Step 165
- [ ] `step2` created at Step 173
- [ ] `step3a` created at Step 184
- [ ] `step3b` created at Step 189
- [ ] `step4a` created at Step 191
- [ ] `step4b` created at Step 193
- [ ] `step5` created at Step 208
- [ ] `step6a` created at Step 219
- [ ] `step6b` created at Step 221
- [ ] `step7` created at Step 237

---

## Phase 1: Requirements and application workflow (Steps 1–6)

### Step 1: Read the requirements and list the features

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 2: Map the user roles and user journeys

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 3: Sketch the screens and navigation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 4: Design the data models on paper

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 5: Draft the REST API contract

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 6: Understand the full request-response lifecycle (browser → React → Axios → Express → middleware → controller → (later) service → repository → Mongoose → MongoDB → back), with Mermaid sequence diagram

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 2: Git and project initialization, frontend setup (Steps 7–16)

### Step 7: Install and verify the tools

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 8: Initialize Git in the project folder

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 9: Create the React + Vite + TypeScript app in `frontend/` (`npm create vite@latest frontend -- --template react-ts`), clean boilerplate

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 10: Verify TypeScript strict mode in the frontend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 11: Configure ESLint and Prettier for the frontend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 12: Install and configure Tailwind CSS (Vite plugin), base styles

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 13: Create the frontend folder structure

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 14: Set up React Router with placeholder pages

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 15: Set up Vitest + React Testing Library and write the first smoke test

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 16: Create the AuthLayout for public pages

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 3: Login page UI (Steps 17–23)

### Step 17: Understand the login feature and the UI flow

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 18: Build the static Login page layout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 19: Create a reusable TextInput component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 20: Make email and password controlled inputs with useState

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 21: Add the show/hide password toggle

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 22: Create a reusable Button component with variants and native props

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 23: Handle the form submit event

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 4: Login form validation and behavior (Steps 24–32)

### Step 24: Add required-field validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 25: Add email format validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 26: Add password rules validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 27: Display field-level error messages and touched/blur behavior

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 28: Move validation to React Hook Form + Zod (`validation/auth.schema.ts`, zodResolver, z.infer) — explain why after doing it by hand

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 29: Handle the submitting state

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 30: Add mock login success and error states

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 31: Write the login form tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 32: Refactor: extract `useLoginForm` hook and `LoginForm` component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 5: Backend initialization and MongoDB connection (Steps 33–47)

### Step 33: Understand the backend request lifecycle and Express middleware

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 34: Initialize the Node + TypeScript backend project

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 35: Configure TypeScript strict mode and the dev/build scripts

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 36: Configure ESLint and Prettier for the backend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 37: Create the backend folder structure

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 38: Create the Express app and the server entry point

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 39: Add JSON body parsing, CORS and request logging middleware

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 40: Add the health-check endpoint

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 41: Load environment variables with dotenv and create `.env.example`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 42: Validate environment variables with Zod

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 43: Connect to MongoDB with Mongoose

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 44: Add the 404 handler and a basic centralized error handler

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 45: Set up Jest, ts-jest and Supertest; test the health check

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 46: Test the foundation with Postman

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 47: Refactor and verify the backend foundation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 6: User model and authentication API (Steps 48–57)

### Step 48: Understand users, password hashing and JWT

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 49: Create the User Mongoose model

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 50: Write a seed script for the admin and viewer users

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 51: Write the login Zod schema

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 52: Implement the login endpoint in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 53: Generate JWT access tokens on login

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 54: Return safe errors for invalid credentials

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 55: Write integration tests for login

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 56: Test login with Postman and save the token to the environment

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 57: Review the login code: what is still mixed together, and why we wait before adding layers

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 7: Frontend/backend authentication integration (Steps 58–67)

### Step 58: Understand CORS and how the browser calls the API

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 59: Configure frontend environment variables

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 60: Create the Axios client instance

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 61: Define the auth and API DTO types

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 62: Create the auth API module

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 63: Replace the mock login with the real API call

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 64: Handle invalid credentials and network errors in the UI

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 65: Store the token and user after a successful login

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 66: Redirect to the dashboard after login

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 67: Test the integrated login flow and update the frontend tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 8: JWT middleware, protected routes and logout (Steps 68–83)

### Step 68: Understand JWT verification and the Authorization header

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 69: Type `req.user` with Express declaration merging

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 70: Implement the authentication middleware

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 71: Add `GET /api/auth/me` as the first protected route

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 72: Write tests for the auth middleware and `/me`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 73: Create AuthContext and AuthProvider

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 74: Create the useAuth hook

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 75: Restore the session on page reload

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 76: Add an Axios request interceptor to attach the token

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 77: Add an Axios response interceptor to handle 401

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 78: Implement the ProtectedRoute component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 79: Keep logged-in users away from the login page

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 80: Implement logout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 81: Test the full login → protected page → reload → logout flow manually

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 82: Write frontend tests for AuthContext and ProtectedRoute

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 83: Refactor the frontend auth code

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 9: Dashboard and application layout (Steps 84–91)

### Step 84: Design the authenticated layout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 85: Build the AppLayout with nested routes

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 86: Build the Sidebar navigation with active links

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 87: Build the Header with user info and the logout button

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 88: Build the Dashboard page with placeholder cards

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 89: Make the layout responsive

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 90: Add the NotFound page and route fallback

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 91: Write layout tests and refactor the layout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 10: Recipient creation UI (Steps 92–100)

### Step 92: Understand the recipient entity and the create form

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 93: Define the Recipient frontend types

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 94: Build the RecipientForm page layout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 95: Add the name, email and phone fields

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 96: Build a TagInput component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 97: Add the recipient Zod schema and React Hook Form validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 98: Handle submit with a mock create function

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 99: Write the RecipientForm tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 100: Refactor: create a reusable FormField component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 11: Recipient creation API, fat controller (Steps 101–107)

### Step 101: Understand the recipient API and why we start with a fat controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 102: Create the Recipient Mongoose model

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 103: Create the recipient routes and mount them under `/api/recipients`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 104: Implement `POST /api/recipients` with all logic in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 105: Handle a duplicate email with 409 in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 106: Test creating a recipient with Postman

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 107: Write integration tests for creating a recipient

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 12: Recipient creation integration (Steps 108–112)

### Step 108: Create the recipients API module

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 109: Connect the RecipientForm to the real API

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 110: Show server validation errors and the duplicate-email error on the form

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 111: Add a success toast and navigate to the list

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 112: Test the integrated create flow and update the tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 13: Recipient listing UI (Steps 113–117)

### Step 113: Build the RecipientList page layout with mock data

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 114: Build a reusable Table component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 115: Render recipient rows and tags as badges

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 116: Add loading, empty and error states

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 117: Write the RecipientList tests with mock data

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 14: Recipient listing API (Steps 118–122)

### Step 118: Implement `GET /api/recipients` in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 119: Define the shared `ApiResponse<T>` and `Paginated<T>` types

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 120: Create the useRecipients hook to fetch the list

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 121: Connect the RecipientList page to the API

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 122: Test the listing with Postman and integration tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 15: Pagination (Steps 123–128)

### Step 123: Understand offset pagination

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 124: Parse and validate `page` and `limit` query parameters in the list controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 125: Return pagination metadata

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 126: Build a reusable Pagination component

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 127: Store the current page in the URL

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 128: Connect pagination to the API and test it

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 16: Search and debouncing (Steps 129–137)

### Step 129: Add the search input UI

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 130: Store the search value in state and filter mock data locally

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 131: Understand local search versus server-side search

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 132: Implement server-side search in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 133: Implement debouncing inline with useEffect and setTimeout

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 134: Extract a reusable useDebounce hook and test it

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 135: Connect the debounced search to the backend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 136: Handle race conditions with AbortController and test the search

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 137: Refactor the search code

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 17: Filtering (Steps 138–142)

### Step 138: Build the filter UI

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 139: Add filter query parameters to the backend with validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 140: Add the distinct tags endpoint (`GET /api/recipients/tags`) and load tag options

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 141: Combine search, filters and pagination in URL state

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 142: Add "clear filters" and test filtering

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 18: Recipient details (Steps 143–146)

### Step 143: Implement `GET /api/recipients/:id`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 144: Build the RecipientDetails page with useParams

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 145: Handle loading, not-found and error states, and link from the list

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 146: Test the details page and API

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 19: Recipient editing (Steps 147–150)

### Step 147: Implement `PATCH /api/recipients/:id` in the controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 148: Reuse the RecipientForm for edit mode

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 149: Connect editing to the API and handle errors

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 150: Test editing

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 20: Soft deletion and the `step0` baseline (Steps 151–156)

### Step 151: Understand soft delete versus hard delete

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 152: Implement `DELETE /api/recipients/:id` as a soft delete

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 153: Build a ConfirmDialog component and the delete button

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 154: Update the list after deleting and handle errors

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 155: Test soft deletion

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 156: Review the fat controller and create the `step0` tag (milestone tag `step0`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step0`

## Phase 21: Single Responsibility refactor (Steps 157–165)

### Step 157: Identify the responsibilities mixed in the fat recipient controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 158: Add the ApiError class and the asyncHandler utility

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 159: Upgrade the error handler

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 160: Create the validate middleware and move the recipient Zod schemas to `recipient.validation.ts`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 161: Create the recipient repository

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 162: Create the recipient service

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 163: Slim down the controller and wire everything in the module's `index.ts`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 164: Apply SRP to the auth module

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 165: Run all tests, study the diff and create the `step1` tag (milestone tag `step1`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step1`

## Phase 22: Dependency Inversion refactor (Steps 166–173)

### Step 166: Understand why the service is still hard to unit test

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 167: Define the RecipientRepository interface

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 168: Inject the repository into RecipientService through the constructor and wire it in `index.ts`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 169: Create the InMemoryRecipientRepository fake

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 170: Write RecipientService unit tests

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 171: Apply DIP to the auth module

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 172: Frontend DIP review: keep HTTP behind the API modules

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 173: Study the diff and create the `step2` tag (milestone tag `step2`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step2`

## Phase 23: Bulk import and Open/Closed (Steps 174–189)

### Step 174: Understand bulk import and multipart file uploads

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 175: Configure Multer (memory storage, `MAX_UPLOAD_MB`, file-type filter → 415, size → 413) in `shared/middlewares/upload.ts`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 176: Create the import route and controller

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 177: Parse CSV files with csv-parse inside `import.service.ts`

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 178: Add Excel parsing with xlsx to the same switch

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 179: Validate each row with Zod and collect row errors

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 180: Save the valid rows

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 181: Build the Import page UI

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 182: Upload the file with FormData and show progress

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 183: Display the import results and row errors

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 184: Test the import flow with sample files and create the `step3a` tag (milestone tag `step3a`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step3a`

### Step 185: Understand the Open/Closed problem in the import switch

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 186: Define the Importer interface and the ImportResult type

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 187: Extract the CsvImporter and ExcelImporter classes

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 188: Create the importer registry and refactor `import.service.ts` to use it

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 189: Add the JsonImporter without editing `import.service.ts`, unit-test each importer, and create the `step3b` tag (milestone tag `step3b`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step3b`

## Phase 24: Liskov Substitution refactor (Steps 190–193)

### Step 190: Understand LSP and behavioral contracts

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 191: Create the bad ExcelImporter and show how it breaks the service (milestone tag `step4a`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step4a`

### Step 192: Write the importer contract down (TSDoc on the interface) and a shared contract test suite

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 193: Fix every importer to honor the contract, run the contract tests against all importers, and create the `step4b` tag (milestone tag `step4b`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step4b`

## Phase 25: Email and SMS channels (Steps 194–202)

### Step 194: Understand the messaging feature and why the senders are mocks

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 195: Define the Channel and SendResult types and the MessageSender interface

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 196: Implement the EmailSender mock

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 197: Implement the SmsSender mock

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 198: Create the sender registry and the channel service

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 199: Implement `POST /api/messages/send` with validation

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 200: Build the SendMessage page

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 201: Connect the SendMessage page to the API and show per-recipient results

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 202: Write unit tests for the senders and the channel service

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 26: Delivery logs (Steps 203–208)

### Step 203: Create the DeliveryLog model and repository

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 204: Save a delivery log for every send attempt

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 205: Implement `GET /api/deliveries` with pagination and filters

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 206: Build the DeliveryLogs page

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 207: Show the delivery history on the RecipientDetails page

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 208: Test delivery logging and create the `step5` tag (milestone tag `step5`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step5`

## Phase 27: Roles and permissions (Steps 209–214)

### Step 209: Understand authentication versus authorization

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 210: Implement the roleCheck middleware

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 211: Protect the write routes for admins only and test the 403 responses

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 212: Make the UI role-aware

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 213: Handle 403 errors in the UI

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 214: Write role tests for the backend and frontend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 28: Consent management and Interface Segregation (Steps 215–221)

### Step 215: Understand per-channel consent

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 216: Create the Consent model and repository

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 217: Implement the consent endpoints

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 218: Build the consent toggles on the RecipientDetails page

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 219: Enforce consent before sending (status `skipped`) using a fat `IRecipientService` dependency (milestone tag `step6a`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step6a`

### Step 220: Understand the Interface Segregation problem

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 221: Split into ConsentChecker and RoleReader, refactor the channel service, requireRole and tests (milestone tag `step6b`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step6b`

## Phase 29: Integration and end-to-end tests (Steps 222–228)

### Step 222: Review the testing pyramid and find coverage gaps

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 223: Create shared test helpers

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 224: Write the full API integration suite for the recipient lifecycle

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 225: Write integration tests for import, messaging, consent and roles

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 226: Write frontend integration tests for the recipient list

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 227: Run a manual end-to-end test

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 228: Add coverage reports and test scripts

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

## Phase 30: Seed data, security, optimization and deployment readiness (Steps 229–237)

### Step 229: Extend the seed script

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 230: Optional: wrap bulk import in a MongoDB transaction

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 231: Harden security

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 232: Optimize database queries and indexes

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 233: Optimize the frontend

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 234: Prepare logging and error responses for production

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 235: Create production builds and environment configuration

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 236: Write the application README.md

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed

### Step 237: Final review, full test run, and the `step7` tag (milestone tag `step7`)

- [ ] Implemented
- [ ] Refactored
- [ ] Tested
- [ ] Understood
- [ ] Committed and tagged `step7`

---

## Session log

Add one line per session: the date, the steps completed, and anything to revisit.

- _YYYY-MM-DD: Steps … completed. Revisit: …_
