// Creates (or resets) the shared test account. Safe to run again at any time.
// Usage: npm run seed
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth'
import { collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore/lite'
import { connect } from './firebase.mjs'

const EMAIL = 'demo@tickoff.example.com'
const PASSWORD = 'tickoff-demo-2026'

// Lists are written oldest first; the app shows the newest first.
const LISTS = [
  ['Books to read', [['Half of a Yellow Sun', true], ['Homegoing', false]]],
  [
    'Trip to Cape Coast',
    [
      ['Book the bus tickets', true],
      ['Charge the camera', false],
      ['Pack sunscreen', false],
      ['Download the castle tour map', false],
    ],
  ],
  [
    'Groceries',
    [
      ['Tomatoes', false],
      ['Gari', false],
      ['Eggs', true],
      ['Oat milk', false],
      ['Coffee', true],
    ],
  ],
]

const { auth, db } = connect('seed')

const { user } = await signInWithEmailAndPassword(auth, EMAIL, PASSWORD).catch((error) => {
  // Only a missing account is worth creating; anything else should be reported as it is.
  if (!['auth/invalid-credential', 'auth/user-not-found'].includes(error.code)) throw error
  return createUserWithEmailAndPassword(auth, EMAIL, PASSWORD)
})
const lists = collection(db, 'users', user.uid, 'lists')

for (const list of (await getDocs(lists)).docs) {
  for (const item of (await getDocs(collection(list.ref, 'items'))).docs) await deleteDoc(item.ref)
  await deleteDoc(list.ref)
}

for (const [name, items] of LISTS) {
  const list = doc(lists)
  await setDoc(list, { name, createdAt: serverTimestamp() })
  for (const [text, done] of items) {
    await setDoc(doc(collection(list, 'items')), { text, done, createdAt: serverTimestamp() })
  }
}

console.log(`Seeded ${LISTS.length} lists for ${EMAIL} / ${PASSWORD}`)
process.exit(0)
