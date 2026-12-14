import { useMutation, useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type QueryDocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore/lite'
import { toast } from 'sonner'
import { db } from '@/lib/firebase'

export const LIST_NAME_MAX = 60
export const ITEM_TEXT_MAX = 200

export type TodoList = { id: string; name: string; createdAt: number }
export type TodoItem = { id: string; text: string; done: boolean; createdAt: number }

const listsRef = (uid: string) => collection(db, 'users', uid, 'lists')
const itemsRef = (uid: string, listId: string) =>
  collection(db, 'users', uid, 'lists', listId, 'items')

const listsKey = (uid: string) => ['lists', uid] as const
const itemsKey = (uid: string, listId: string) => ['items', uid, listId] as const

export const newListId = (uid: string) => doc(listsRef(uid)).id
export const newItemId = (uid: string, listId: string) => doc(itemsRef(uid, listId)).id

function fromDoc<T>(snapshot: QueryDocumentSnapshot): T {
  const data = snapshot.data()
  return { ...data, id: snapshot.id, createdAt: (data.createdAt as Timestamp).toMillis() } as T
}

export function useLists(uid: string) {
  return useQuery({
    queryKey: listsKey(uid),
    queryFn: async () => {
      const snapshot = await getDocs(query(listsRef(uid), orderBy('createdAt', 'desc')))
      return snapshot.docs.map((d) => fromDoc<TodoList>(d))
    },
  })
}

export function useItems(uid: string, listId: string, enabled = true) {
  return useQuery({
    queryKey: itemsKey(uid, listId),
    enabled,
    queryFn: async () => {
      const snapshot = await getDocs(
        query(itemsRef(uid, listId), orderBy('createdAt', 'asc')),
      )
      return snapshot.docs.map((d) => fromDoc<TodoItem>(d))
    },
  })
}

/** Applies a change to the cache at once, and rolls it back if the server refuses it. */
function useOptimistic<Item, Vars>(options: {
  key: QueryKey
  write: (vars: Vars) => Promise<void>
  apply: (current: Item[], vars: Vars) => Item[]
  failure: string
  success?: string
}) {
  const client = useQueryClient()
  return useMutation({
    mutationKey: options.key,
    mutationFn: options.write,
    onMutate: async (vars: Vars) => {
      await client.cancelQueries({ queryKey: options.key })
      const previous = client.getQueryData<Item[]>(options.key)
      client.setQueryData<Item[]>(options.key, (current) => options.apply(current ?? [], vars))
      return { previous }
    },
    onSuccess: () => {
      if (options.success) toast.success(options.success)
    },
    onError: (_error, _vars, context) => {
      client.setQueryData(options.key, context?.previous)
      toast.error(options.failure)
    },
    onSettled: () => {
      // Refetch only after the last in-flight change, so rows don't flicker back.
      if (client.isMutating({ mutationKey: options.key }) === 1) {
        return client.invalidateQueries({ queryKey: options.key })
      }
    },
  })
}

export function useCreateList(uid: string) {
  return useOptimistic<TodoList, { id: string; name: string }>({
    key: listsKey(uid),
    write: ({ id, name }) =>
      setDoc(doc(listsRef(uid), id), { name, createdAt: serverTimestamp() }),
    apply: (lists, { id, name }) => [{ id, name, createdAt: Date.now() }, ...lists],
    failure: 'Couldn’t create the list. Try again.',
  })
}

export function useRenameList(uid: string) {
  return useOptimistic<TodoList, { id: string; name: string }>({
    key: listsKey(uid),
    write: ({ id, name }) => updateDoc(doc(listsRef(uid), id), { name }),
    apply: (lists, { id, name }) => lists.map((l) => (l.id === id ? { ...l, name } : l)),
    failure: 'Couldn’t rename the list. Try again.',
  })
}

export function useDeleteList(uid: string) {
  return useOptimistic<TodoList, { id: string }>({
    key: listsKey(uid),
    write: async ({ id }) => {
      // Firestore doesn't cascade: remove the items first, then the list itself.
      const { docs } = await getDocs(itemsRef(uid, id))
      for (let start = 0; start < docs.length; start += 500) {
        const batch = writeBatch(db)
        for (const item of docs.slice(start, start + 500)) batch.delete(item.ref)
        await batch.commit()
      }
      await deleteDoc(doc(listsRef(uid), id))
    },
    apply: (lists, { id }) => lists.filter((l) => l.id !== id),
    failure: 'Couldn’t delete the list. Try again.',
    success: 'List deleted',
  })
}

export function useAddItem(uid: string, listId: string) {
  return useOptimistic<TodoItem, { id: string; text: string }>({
    key: itemsKey(uid, listId),
    write: ({ id, text }) =>
      setDoc(doc(itemsRef(uid, listId), id), { text, done: false, createdAt: serverTimestamp() }),
    apply: (items, { id, text }) => [...items, { id, text, done: false, createdAt: Date.now() }],
    failure: 'Couldn’t add that. Try again.',
  })
}

export function useUpdateItem(uid: string, listId: string) {
  return useOptimistic<TodoItem, { id: string; text?: string; done?: boolean }>({
    key: itemsKey(uid, listId),
    write: ({ id, ...changes }) => updateDoc(doc(itemsRef(uid, listId), id), changes),
    apply: (items, { id, ...changes }) =>
      items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
    failure: 'Couldn’t save that change. Try again.',
  })
}

export function useDeleteItem(uid: string, listId: string) {
  return useOptimistic<TodoItem, { id: string }>({
    key: itemsKey(uid, listId),
    write: ({ id }) => deleteDoc(doc(itemsRef(uid, listId), id)),
    apply: (items, { id }) => items.filter((item) => item.id !== id),
    failure: 'Couldn’t delete that. Try again.',
  })
}
