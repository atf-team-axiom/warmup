import { Link, useNavigate } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { ListMenu } from '@/components/list-menu'
import { LoadError } from '@/components/load-error'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/lib/auth'
import {
  LIST_NAME_MAX,
  newListId,
  useCreateList,
  useItems,
  useLists,
  type TodoList,
} from '@/lib/data'
import { tabColor } from '@/lib/tab-color'

export function ListsPage() {
  const user = useUser()
  if (!user) return null
  return <Lists uid={user.uid} />
}

function Lists({ uid }: { uid: string }) {
  const lists = useLists(uid)
  const create = useCreateList(uid)
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = name.trim()
    if (!next) return setError('Give the list a name first.')
    const id = newListId(uid)
    create.mutate({ id, name: next })
    setName('')
    void navigate({ to: '/lists/$listId', params: { listId: id } })
  }

  return (
    <main>
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Your lists</h1>

      <form onSubmit={submit} noValidate className="mt-5">
        <div className="flex gap-2">
          <Input
            aria-label="New list name"
            placeholder="New list, e.g. Groceries"
            value={name}
            maxLength={LIST_NAME_MAX}
            aria-invalid={Boolean(error)}
            onChange={(e) => {
              setName(e.target.value)
              setError('')
            }}
          />
          <Button type="submit" size="lg">
            <PlusIcon />
            <span>
              Create<span className="max-sm:sr-only"> list</span>
            </span>
          </Button>
        </div>
        <p aria-live="polite" className="mt-2 font-semibold text-destructive empty:hidden">
          {error}
        </p>
      </form>

      <div className="mt-8">
        {lists.isPending ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-40 rounded-2xl bg-card" />
            ))}
          </div>
        ) : lists.isError && !lists.data ? (
          <LoadError what="your lists" onRetry={() => lists.refetch()} />
        ) : lists.data.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-input p-8 text-center">
            <h2 className="text-2xl font-extrabold">No lists yet</h2>
            <p className="mt-1 text-muted-foreground">
              Type a name above and press Create to start one.
            </p>
          </div>
        ) : (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {lists.data.map((list, index) => (
              <ListCard key={list.id} uid={uid} list={list} index={index} />
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}

function ListCard({ uid, list, index }: { uid: string; list: TodoList; index: number }) {
  const items = useItems(uid, list.id)
  const total = items.data?.length ?? 0
  const open = items.data?.filter((item) => !item.done).length ?? 0

  return (
    <motion.li
      initial={{ opacity: 0, y: -16, rotate: index % 2 ? 2 : -2 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      whileHover={{ y: -4, rotate: index % 2 ? 1 : -1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 24, delay: Math.min(index, 8) * 0.04 }}
      className="paper relative flex min-w-0 flex-col overflow-hidden"
    >
      <div
        aria-hidden
        className="h-5 border-b-2 border-foreground"
        style={{ backgroundColor: tabColor(list.id) }}
      />
      <div className="flex items-start gap-2 py-3 pr-2 pl-4">
        <h2 className="min-w-0 flex-1 pt-1.5 text-xl font-extrabold [overflow-wrap:anywhere]">
          {/* The ::after stretches the link over the whole card. */}
          <Link
            to="/lists/$listId"
            params={{ listId: list.id }}
            className="after:absolute after:inset-0"
          >
            {list.name}
          </Link>
        </h2>
        <div className="relative z-10">
          <ListMenu uid={uid} list={list} />
        </div>
      </div>
      <p className="mt-auto px-4 pb-4 font-bold text-muted-foreground">
        {items.isPending ? (
          'Counting…'
        ) : items.isError && !items.data ? (
          'Count unavailable'
        ) : open > 0 ? (
          <>
            <span className="font-heading text-4xl font-extrabold text-foreground">{open}</span> open
          </>
        ) : total > 0 ? (
          <span className="text-done">0 open, all done</span>
        ) : (
          '0 open, nothing added yet'
        )}
      </p>
    </motion.li>
  )
}
