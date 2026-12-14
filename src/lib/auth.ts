import { FirebaseError } from 'firebase/app'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { useSyncExternalStore } from 'react'
import { auth } from '@/lib/firebase'

const subscribe = (onChange: () => void) => onAuthStateChanged(auth, onChange)

export function useUser(): User | null {
  return useSyncExternalStore(subscribe, () => auth.currentUser)
}

export type AuthErrors = { email?: string; password?: string; form?: string }

/** Turns a Firebase Auth failure into a message next to the field it concerns. */
export function toAuthErrors(error: unknown): AuthErrors {
  const code = error instanceof FirebaseError ? error.code : ''
  switch (code) {
    case 'auth/email-already-in-use':
      return { email: 'An account with this email already exists. Log in instead.' }
    case 'auth/invalid-email':
      return { email: 'That doesn’t look like an email address.' }
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return { password: 'Use at least 6 characters.' }
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { form: 'Wrong email or password. Check both and try again.' }
    case 'auth/too-many-requests':
      return { form: 'Too many attempts. Wait a few minutes, then try again.' }
    case 'auth/network-request-failed':
      return { form: 'Can’t reach the server. Check your connection and try again.' }
    default:
      return { form: 'Something went wrong. Please try again.' }
  }
}
