# Tickoff

A to-do list web app with user accounts, built for the Warm Up Exercise ([brief](docs/brief.pdf), [plan](PLAN.md)).

**Live app: https://tickoff-self.vercel.app**

**Source code: https://github.com/atf-team-axiom/warmup**

## Test account

| Email | Password |
| --- | --- |
| `demo@tickoff.example.com` | `tickoff-demo-2026` |

It holds three lists with a mix of done and open items. The account is shared, so its contents may have been changed by someone else. `npm run seed` resets it.

## What was built

- Sign up, log in and log out with email and password. The session survives a refresh.
- Signed-out visitors are sent to the login page.
- Create, rename and delete lists, with a confirmation before deleting.
- Add, edit, tick, untick and delete items. Done items are struck through and moved under "Done".
- Each list shows how many items are open.
- Data is stored in Firestore, so it follows you to any device.
- Works on phones and desktop browsers.

## Stack and hosting

- Vite, React and TypeScript single-page app
- TanStack Router (route guards) and TanStack Query (data, optimistic updates)
- Firebase Authentication and Cloud Firestore (`europe-west1`)
- shadcn/ui, Tailwind CSS v4 and Motion
- Hosted on Vercel

## Run it locally

You need Node.js 22 or newer.

```sh
npm install
```

Copy `.env.example` to `.env.local` and fill in the web app config of a Firebase project, then:

```sh
npm run dev
```

Open http://localhost:5173.

### Set up your own Firebase project

```sh
npm install -g firebase-tools
firebase login
firebase projects:create <project-id>
firebase apps:create web tickoff-web --project <project-id>
firebase apps:sdkconfig web --project <project-id>
firebase firestore:databases:create "(default)" --location europe-west1 --project <project-id>
firebase deploy --only firestore:rules,auth --project <project-id>
```

The `sdkconfig` command prints the values for `.env.local`. Create the database before the first deploy, or Firebase creates it for you in the US.

## Data and security

```
users/{uid}/lists/{listId}                 name, createdAt
users/{uid}/lists/{listId}/items/{itemId}  text, done, createdAt
```

[`firestore.rules`](firestore.rules) lets a signed-in user reach only the documents under their own `uid`, and checks field names, types and lengths. Everything else is denied. The UI is not trusted for any of this.

`npm run check:rules` tests the deployed rules as two temporary users and a signed-out visitor, then removes what it created.

Passwords are handled by Firebase Authentication and never stored by the app. No secrets are in the repository. The `VITE_FIREBASE_*` values identify the project and are visible in the browser by design.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Lint with oxlint |
| `npm run check:rules` | Test the Firestore security rules |
| `npm run seed` | Create or reset the test account |

## Known issues

- Changes made on another device appear when you return to the tab or reload, not live.
- The app needs a connection. A change made offline is undone and an error is shown.
- Deleting a very large list takes a moment, because its items are removed first. If it is interrupted, delete the list again.
- Email addresses are not verified, and there is no password reset.
