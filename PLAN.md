# Warm Up Exercise: To-Do List Web App — Build Plan

Source brief: [docs/brief.pdf](docs/brief.pdf) ("Warm Up Exercise Brief: To-Do List Web App", Dec 9, 2026). Read it first; it is the source of truth if this plan disagrees. Deliverables: live HTTPS URL, repo link, README, test account (with a mix of done/open items). Stretch goals are OUT OF SCOPE for now.

## Decisions made
- Stack: Vite + React + TypeScript SPA, TanStack Router (route guards), TanStack Query (data), Firebase Auth (email + password) + Firestore, shadcn/ui + Tailwind v4. Zustand only if genuinely needed.
- Hosting: Vercel (SPA rewrite to index.html). Firebase project to be created via the firebase CLI (already logged in locally as the user; re-login on the VPS).
- Design: warm, playful, tactile. Soft palette, rounded cards, satisfying check animations, light micro-interactions. Use skills: brand-design, frontend-design-guidelines, design-taste, page-load-animations (framer-motion/motion). Must be responsive (phone + desktop) and usable by a first-time user without instructions.
- Workflow: commit at each step (small, meaningful commits). Remote: https://github.com/atf-team-axiom/warmup.git (branch main).

## Required features (all must work on the live URL)
Auth: sign up (email+password), log in/out, session persists across refresh, signed-out users redirected to /login and can't see list data, clear errors for wrong credentials / duplicate account / empty fields.
Lists: create with name, rename, delete (with confirmation), user sees only their own lists.
Items: add, edit text, toggle done/undone, done items visibly different (strikethrough + moved to bottom), delete, each list shows open-item count.
Data: stored in Firestore; same data from any browser/device; one user can never read/write another's data (enforced by Firestore security rules, not just UI).

## Steps (commit after each)
1. [done locally] Scaffold Vite react-ts in repo root; .gitignore covers .env*, .vercel, .firebase.
2. Install deps: firebase, @tanstack/react-router, @tanstack/react-query, tailwindcss, @tailwindcss/vite, dev: @tanstack/router-plugin. (Earlier install hung on a slow connection; retry on VPS.)
3. Tailwind v4 + path alias `@/` + `npx shadcn@latest init`; add components (button, input, card, dialog/alert-dialog, checkbox, dropdown-menu, sonner, label, skeleton).
4. Run brand-design to pick palette/typography; apply tokens (light mode only is fine).
5. Create Firebase project via CLI; enable Email/Password Auth and Firestore; register web app; put config in `.env.local` (VITE_FIREBASE_*), commit `.env.example` only.
6. Firestore model: `users/{uid}/lists/{listId}` {name, createdAt, openCount?}, `users/{uid}/lists/{listId}/items/{itemId}` {text, done, createdAt}. Compute open count from items (or maintain via transaction/batch). Rules: allow read/write only if `request.auth.uid == uid`; validate field types/lengths. Deploy with `firebase deploy --only firestore:rules`.
7. Auth layer: AuthProvider (onAuthStateChanged, browserLocalPersistence), TanStack Router `beforeLoad` guards (/login, /signup public; / and /lists/$listId protected), map Firebase error codes to friendly messages.
8. Data layer: TanStack Query hooks (useLists, useItems, mutations with optimistic updates) over Firestore.
9. UI: login/signup pages, lists dashboard (cards with open count, create/rename/delete-confirm), list detail (add/edit/toggle/delete items, done items sorted to bottom, empty states, skeleton loading, toasts, animations).
10. Responsive + usability pass; verify in browser at mobile and desktop widths.
11. Vercel: `vercel.json` SPA rewrite, set VITE_FIREBASE_* env vars, deploy, add the Vercel domain to Firebase Auth authorized domains.
12. Seed a test account with one+ lists and mixed done/open items.
13. README: what was built, stack + hosting, run locally (env vars, firebase setup), known issues, test account credentials.
14. Final end-to-end check on the live URL against every requirement above; run the code-review/security-review skills; confirm no secrets in repo.

## Notes
- Firebase web config is not secret, but keep it in env vars anyway; never commit service-account keys.
- Vercel CLI is not installed locally; use `npx vercel` or `npm i -g vercel`, then `vercel login`.
- Windows PowerShell on the original machine; the VPS may be Linux, so avoid shell-specific commands in the README.
