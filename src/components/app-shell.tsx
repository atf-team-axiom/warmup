import { Link, Outlet } from '@tanstack/react-router'
import { signOut } from 'firebase/auth'
import { LogOutIcon } from 'lucide-react'
import { Logo } from '@/components/logo'
import { Button } from '@/components/ui/button'
import { useUser } from '@/lib/auth'
import { auth } from '@/lib/firebase'

export function AppShell() {
  const user = useUser()
  // The guard guarantees a user; this covers the instant between logout and redirect.
  if (!user) return null

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
      <header className="flex items-center justify-between gap-3 py-4 sm:py-6">
        <Link to="/" className="rounded-lg" aria-label="Tickoff, your lists">
          <Logo />
        </Link>
        <div className="flex min-w-0 items-center gap-3">
          <span className="hidden truncate text-sm font-semibold text-muted-foreground sm:block">
            {user.email}
          </span>
          <Button variant="outline" onClick={() => signOut(auth)}>
            <LogOutIcon />
            Log out
          </Button>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
