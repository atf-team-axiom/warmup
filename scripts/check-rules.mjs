// Attacks the deployed Firestore rules as two throwaway users and a signed-out visitor.
// Usage: npm run check:rules
import { createUserWithEmailAndPassword, deleteUser } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore/lite'
import { randomUUID } from 'node:crypto'
import { connect } from './firebase.mjs'

const owner = connect('owner')
const intruder = connect('intruder')
const visitor = connect('visitor')
let failures = 0

async function expect(outcome, label, action) {
  let actual = 'allowed'
  try {
    await action()
  } catch (error) {
    actual = error.code === 'permission-denied' ? 'denied' : `error ${error.code}`
  }
  if (actual !== outcome) failures++
  console.log(`${actual === outcome ? 'ok  ' : 'FAIL'} ${label}: ${actual}`)
}

async function signUp({ auth }) {
  const email = `rules-${randomUUID()}@example.com`
  return (await createUserWithEmailAndPassword(auth, email, randomUUID())).user
}

const alice = await signUp(owner)
const mallory = await signUp(intruder)

const listPath = `users/${alice.uid}/lists/private`
const itemPath = `${listPath}/items/one`
const list = () => ({ name: 'Private', createdAt: serverTimestamp() })
const item = () => ({ text: 'Secret', done: false, createdAt: serverTimestamp() })
const at = ({ db }, path) => doc(db, path)

try {
  await expect('allowed', 'owner creates a list', () => setDoc(at(owner, listPath), list()))
  await expect('allowed', 'owner adds an item', () => setDoc(at(owner, itemPath), item()))
  await expect('allowed', 'owner reads the items', () =>
    getDocs(collection(owner.db, `${listPath}/items`)),
  )

  for (const [who, client] of [
    ['other user', intruder],
    ['signed-out visitor', visitor],
  ]) {
    await expect('denied', `${who} lists the lists`, () =>
      getDocs(collection(client.db, `users/${alice.uid}/lists`)),
    )
    await expect('denied', `${who} reads a list`, () => getDoc(at(client, listPath)))
    await expect('denied', `${who} reads an item`, () => getDoc(at(client, itemPath)))
    await expect('denied', `${who} renames a list`, () =>
      updateDoc(at(client, listPath), { name: 'Mine now' }),
    )
    await expect('denied', `${who} creates a list`, () =>
      addDoc(collection(client.db, `users/${alice.uid}/lists`), list()),
    )
    await expect('denied', `${who} adds an item`, () =>
      addDoc(collection(client.db, `${listPath}/items`), item()),
    )
    await expect('denied', `${who} ticks an item`, () =>
      updateDoc(at(client, itemPath), { done: true }),
    )
    await expect('denied', `${who} deletes an item`, () => deleteDoc(at(client, itemPath)))
    await expect('denied', `${who} deletes a list`, () => deleteDoc(at(client, listPath)))
  }

  const bad = `users/${alice.uid}/lists/bad`
  await expect('denied', 'blank list name', () =>
    setDoc(at(owner, bad), { ...list(), name: '   ' }),
  )
  await expect('denied', 'list name over 60 characters', () =>
    setDoc(at(owner, bad), { ...list(), name: 'x'.repeat(61) }),
  )
  await expect('denied', 'extra field on a list', () =>
    setDoc(at(owner, bad), { ...list(), admin: true }),
  )
  await expect('denied', 'forged creation time', () =>
    setDoc(at(owner, bad), { ...list(), createdAt: new Date(0) }),
  )
  await expect('denied', 'done that is not true or false', () =>
    updateDoc(at(owner, itemPath), { done: 'yes' }),
  )
  await expect('denied', 'item text over 200 characters', () =>
    updateDoc(at(owner, itemPath), { text: 'x'.repeat(201) }),
  )
  await expect('denied', 'item under a list that does not exist', () =>
    setDoc(at(owner, `${bad}/items/orphan`), item()),
  )
  await expect('denied', 'write outside your own tree', () =>
    setDoc(at(owner, 'public/anything'), { a: 1 }),
  )
} finally {
  await deleteDoc(at(owner, itemPath))
  await deleteDoc(at(owner, listPath))
  await deleteUser(alice)
  await deleteUser(mallory)
}

console.log(failures ? `\n${failures} check(s) failed` : '\nAll rule checks passed')
process.exit(failures ? 1 : 0)
