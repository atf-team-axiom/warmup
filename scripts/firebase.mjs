// Shared setup for the Node scripts. Uses the public web config only: no service-account key.
import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore, setLogLevel } from 'firebase/firestore/lite'

// The checks expect refusals, so keep the SDK from logging each one.
setLogLevel('silent')

export function connect(name) {
  const env = process.env
  const app = initializeApp(
    {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    },
    name,
  )
  return { auth: getAuth(app), db: getFirestore(app) }
}
