import { QueryClient } from '@tanstack/react-query'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  redirect,
} from '@tanstack/react-router'
import { onAuthStateChanged } from 'firebase/auth'
import { AppShell } from '@/components/app-shell'
import { Button } from '@/components/ui/button'
import { auth } from '@/lib/firebase'
import { AuthPage } from '@/pages/auth-page'
import { ListPage } from '@/pages/list-page'
import { ListsPage } from '@/pages/lists-page'

export const queryClient = new QueryClient({
  // 'always': while offline, fail and say so rather than silently holding changes in memory.
  defaultOptions: {
    queries: { staleTime: 15_000, retry: 1, networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
})

function Message({ title, body }: { title: string; body: string }) {
  return (
    <main className="mx-auto grid max-w-md justify-items-center gap-3 px-5 py-20 text-center">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="text-muted-foreground">{body}</p>
      <Button asChild size="lg" className="mt-2">
        <Link to="/">Go to your lists</Link>
      </Button>
    </main>
  )
}

const rootRoute = createRootRoute({
  component: Outlet,
  notFoundComponent: () => (
    <Message title="Nothing on this page" body="The address may be mistyped." />
  ),
  errorComponent: () => (
    <Message title="Something broke" body="Reload the page to try again." />
  ),
})

/** Waits for Firebase to restore any saved session before deciding where to send someone. */
async function isSignedIn() {
  await auth.authStateReady()
  return auth.currentUser !== null
}

const guestRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'guest',
  beforeLoad: async () => {
    if (await isSignedIn()) throw redirect({ to: '/', replace: true })
  },
})

const privateRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'private',
  beforeLoad: async () => {
    if (!(await isSignedIn())) throw redirect({ to: '/login', replace: true })
  },
  component: AppShell,
})

const loginRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/login',
  component: () => <AuthPage key="login" mode="login" />,
})

const signupRoute = createRoute({
  getParentRoute: () => guestRoute,
  path: '/signup',
  component: () => <AuthPage key="signup" mode="signup" />,
})

const listsRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: '/',
  component: ListsPage,
})

const listRoute = createRoute({
  getParentRoute: () => privateRoute,
  path: '/lists/$listId',
  component: ListPage,
})

export const router = createRouter({
  routeTree: rootRoute.addChildren([
    guestRoute.addChildren([loginRoute, signupRoute]),
    privateRoute.addChildren([listsRoute, listRoute]),
  ]),
  defaultPendingComponent: () => (
    <p className="p-10 text-center font-bold text-muted-foreground">Loading…</p>
  ),
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

// Logging in, logging out (here or in another tab) and expiry all re-run the guards.
let currentUid: string | null | undefined
onAuthStateChanged(auth, (user) => {
  const uid = user?.uid ?? null
  if (currentUid !== undefined && currentUid !== uid) {
    if (currentUid) queryClient.clear()
    void router.invalidate()
  }
  currentUid = uid
})
