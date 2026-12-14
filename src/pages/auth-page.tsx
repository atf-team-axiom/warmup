import { Link, useNavigate } from '@tanstack/react-router'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Logo } from '@/components/logo'
import { StruckText } from '@/components/struck-text'
import { Tick } from '@/components/tick'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toAuthErrors, type AuthErrors } from '@/lib/auth'
import { auth } from '@/lib/firebase'

const COPY = {
  login: {
    title: 'Welcome back',
    body: 'Log in to pick up where you left off.',
    submit: 'Log in',
    busy: 'Logging in…',
    other: 'New here?',
    otherLink: 'Create an account',
    otherTo: '/signup',
  },
  signup: {
    title: 'Make your first list',
    body: 'Sign up with an email and a password.',
    submit: 'Sign up',
    busy: 'Signing up…',
    other: 'Already have an account?',
    otherLink: 'Log in',
    otherTo: '/login',
  },
} as const

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const copy = COPY[mode]
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [errors, setErrors] = useState<AuthErrors>({})
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const missing: AuthErrors = {}
    if (!email.trim()) missing.email = 'Enter your email.'
    if (!password) missing.password = 'Enter your password.'
    setErrors(missing)
    if (missing.email || missing.password) return

    setBusy(true)
    try {
      const action = mode === 'login' ? signInWithEmailAndPassword : createUserWithEmailAndPassword
      await action(auth, email.trim(), password)
      await navigate({ to: '/', replace: true })
    } catch (error) {
      setErrors(toAuthErrors(error))
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto grid min-h-svh max-w-5xl content-center gap-10 px-4 py-8 lg:grid-cols-2 lg:items-center lg:gap-16">
      <div className="mx-auto w-full max-w-sm lg:order-2">
        <Logo />
        <h1 className="mt-6 text-4xl font-extrabold tracking-tight">{copy.title}</h1>
        <p className="mt-2 text-muted-foreground">{copy.body}</p>

        <form onSubmit={submit} noValidate className="paper mt-6 grid gap-4 p-5">
          {errors.form && (
            <p role="alert" className="rounded-xl bg-destructive/10 p-3 font-bold text-destructive">
              {errors.form}
            </p>
          )}
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(errors.email)}
              aria-describedby="email-error"
            />
            <p id="email-error" aria-live="polite" className="font-semibold text-destructive empty:hidden">
              {errors.email}
            </p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={show ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby="password-error"
                className="pr-12"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-xl text-muted-foreground"
              >
                {show ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
              </button>
            </div>
            {mode === 'signup' && !errors.password && (
              <p className="text-sm text-muted-foreground">At least 6 characters.</p>
            )}
            <p id="password-error" aria-live="polite" className="font-semibold text-destructive empty:hidden">
              {errors.password}
            </p>
          </div>
          <Button type="submit" size="lg" disabled={busy} className="mt-1">
            {busy ? copy.busy : copy.submit}
          </Button>
        </form>

        <p className="mt-6 text-center">
          {copy.other}{' '}
          <Link to={copy.otherTo} className="font-extrabold underline underline-offset-4">
            {copy.otherLink}
          </Link>
        </p>
      </div>
      <TryIt />
    </main>
  )
}

/** A list you can tick before signing up (desktop only, so phones go straight to the form). */
function TryIt() {
  const [items, setItems] = useState([
    { text: 'Find this list', done: true },
    { text: 'Tick something off', done: false },
    { text: 'Water the plants', done: false },
  ])

  return (
    <section aria-label="Try ticking an item" className="hidden justify-center lg:flex">
      <div className="paper w-80 -rotate-2 overflow-hidden">
        <div className="border-b-2 border-foreground bg-tab-coral px-5 py-3">
          <h2 className="text-xl font-extrabold">Saturday</h2>
        </div>
        <ul className="p-3">
          {items.map((item, index) => (
            <li key={item.text} className="flex items-center gap-2 py-1 text-lg font-semibold">
              <Tick
                done={item.done}
                label={item.text}
                onToggle={() =>
                  setItems((all) =>
                    all.map((it, i) => (i === index ? { ...it, done: !it.done } : it)),
                  )
                }
              />
              <StruckText done={item.done}>{item.text}</StruckText>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
