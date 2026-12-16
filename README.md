# FixTrack

FixTrack helps people report and follow maintenance faults in a hostel or
workplace. Administrators assign faults to technicians, and everyone with
access can follow the repair through its status and repair log.

## Features

- **Users** can sign up, report faults with a location, category, urgency,
  description and optional photos, then track their faults and rate repairs
  after they are resolved.
- **Technicians** can see their assignments, move a fault through its repair
  statuses, and add notes visible to the person who reported it.
- **Administrators** can review all faults, assign or reassign technicians,
  change priority, and create technician accounts.
- **Repair history** records status changes, assignments and repair notes.
- **Access control** is enforced by Supabase authentication and row-level
  security policies. The app also supports light and dark themes.

Sign-up creates a user account. Technician accounts are created by an
administrator; an initial administrator account must be provisioned by a
trusted project operator.

## Tech stack

Next.js 16 App Router, React, TypeScript, Tailwind CSS 4, shadcn/ui and Supabase
(Postgres, Auth and Storage).

## Run locally

### Prerequisites

- Node.js 20.9 or newer
- pnpm
- Docker, to run the local Supabase stack or Supabase Setup on Dashboard

### Setup

1. Install the dependencies:

   ```sh
   pnpm install
   ```

2. Start the local Supabase services:

   ```sh
   pnpm exec supabase start
   ```

   The CLI prints the local API URL and keys. Use those values to configure the
   app in the next step.

3. Create `.env.local` from the example:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   Set `NEXT_PUBLIC_SUPABASE_URL` to the local API URL,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the local publishable key, and
   `SUPABASE_SECRET_KEY` to the local secret key. Keep the secret key
   server-side: never add a `NEXT_PUBLIC_` prefix or commit `.env.local`.

4. Start the app:

   ```sh
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000). New sign-ups have the
   `user` role. Once an administrator is provisioned, they can create
   technician accounts from **Admin → Staff**.

### Useful commands

```sh
pnpm lint
pnpm typecheck
pnpm build
```

The RLS test suite uses a dedicated Supabase development project configured in
`.env.test` (see `.env.test.example`):

```sh
pnpm test:rls
```

These tests create and delete test accounts and records. Use a disposable
development project only; never point `.env.test` at production.

## Main routes

- `/faults` — the signed-in user's faults
- `/faults/new` — report a fault
- `/faults/[id]` — fault details and feedback
- `/assignments` — technician assignments
- `/assignments/[id]` — assignment details and repair updates
- `/admin` — administrator fault overview
- `/admin/faults/[id]` — administrator fault details
- `/admin/staff` — manage technician accounts
