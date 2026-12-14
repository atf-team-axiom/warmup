import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeftIcon, PencilIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ListMenu } from '@/components/list-menu'
import { LoadError } from '@/components/load-error'
import { StruckText } from '@/components/struck-text'
import { Tick } from '@/components/tick'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/lib/auth'
import {
  ITEM_TEXT_MAX,
  newItemId,
  useAddItem,
  useDeleteItem,
  useItems,
  useLists,
  useUpdateItem,
  type TodoItem,
} from '@/lib/data'
import { tabColor } from '@/lib/tab-color'

export function ListPage() {
  const user = useUser()
  const { listId } = useParams({ from: '/private/lists/$listId' })
  if (!user) return null
  return <ListView key={listId} uid={user.uid} listId={listId} />
}

function ListView({ uid, listId }: { uid: string; listId: string }) {
  const navigate = useNavigate()
  // Only lists under your own account are ever looked up, so a foreign id finds nothing.
  const lists = useLists(uid)
  const list = lists.data?.find((l) => l.id === listId)
  const items = useItems(uid, listId, Boolean(list))
  // A cached set of lists may predate this one (made on another device): look again, once.
  const [rechecked, setRechecked] = useState(false)
  const missing = lists.isSuccess && !list
  const { refetch } = lists
  useEffect(() => {
    if (missing && !rechecked) void refetch().finally(() => setRechecked(true))
  }, [missing, rechecked, refetch])

  const back = (
    <Button asChild variant="ghost" className="-ml-3">
      <Link to="/">
        <ArrowLeftIcon />
        All lists
      </Link>
    </Button>
  )

  if (!list) {
    return (
      <main className="mx-auto max-w-2xl">
        {back}
        <div className="mt-4">
          {lists.isPending || lists.isFetching || (missing && !rechecked) ? (
            <Skeleton className="h-64 rounded-2xl bg-card" />
          ) : lists.isError ? (
            <LoadError what="this list" onRetry={() => lists.refetch()} />
          ) : (
            <div className="paper p-8 text-center">
              <h1 className="text-2xl font-extrabold">List not found</h1>
              <p className="mt-1 text-muted-foreground">
                It may have been deleted, or it isn’t one of yours.
              </p>
            </div>
          )}
        </div>
      </main>
    )
  }

  const open = items.data?.filter((item) => !item.done) ?? []
  const done = items.data?.filter((item) => item.done) ?? []

  return (
    <main className="mx-auto max-w-2xl">
      {back}
      <div className="paper mt-3 overflow-hidden">
        <div
          className="flex items-start gap-2 border-b-2 border-foreground py-4 pr-3 pl-5"
          style={{ backgroundColor: tabColor(list.id) }}
        >
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-extrabold tracking-tight [overflow-wrap:anywhere]">
              {list.name}
            </h1>
            <p aria-live="polite" className="font-bold">
              {items.data ? `${open.length} open` : 'Counting…'}
            </p>
          </div>
          <ListMenu uid={uid} list={list} onDeleted={() => navigate({ to: '/', replace: true })} />
        </div>

        <div className="p-3 sm:p-4">
          <AddItem uid={uid} listId={listId} disabled={!items.data} />

          {items.isPending ? (
            <div className="mt-4 grid gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 rounded-xl" />
              ))}
            </div>
          ) : items.isError && !items.data ? (
            <div className="mt-4">
              <LoadError what="these items" onRetry={() => items.refetch()} />
            </div>
          ) : items.data.length === 0 ? (
            <p className="px-3 py-10 text-center text-muted-foreground">
              Nothing here yet. Add your first item above.
            </p>
          ) : (
            <ul className="relative mt-3">
              <AnimatePresence initial={false} mode="popLayout">
                {open.map((item) => (
                  <ItemRow key={item.id} uid={uid} listId={listId} item={item} />
                ))}
                {done.length > 0 && (
                  <motion.li
                    key="done-heading"
                    layout="position"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="px-2 pt-5 pb-1"
                  >
                    <h2 className="text-lg font-extrabold">Done ({done.length})</h2>
                  </motion.li>
                )}
                {done.map((item) => (
                  <ItemRow key={item.id} uid={uid} listId={listId} item={item} />
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </main>
  )
}

function AddItem({ uid, listId, disabled }: { uid: string; listId: string; disabled: boolean }) {
  const add = useAddItem(uid, listId)
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState('')
  const [error, setError] = useState('')

  function submit(event: FormEvent) {
    event.preventDefault()
    const next = text.trim()
    if (!next) return setError('Type something to add.')
    add.mutate({ id: newItemId(uid, listId), text: next })
    setText('')
    input.current?.focus()
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex gap-2">
        <Input
          ref={input}
          autoFocus
          aria-label="New item"
          placeholder="Add an item"
          enterKeyHint="done"
          value={text}
          maxLength={ITEM_TEXT_MAX}
          aria-invalid={Boolean(error)}
          onChange={(e) => {
            setText(e.target.value)
            setError('')
          }}
        />
        <Button type="submit" size="lg" disabled={disabled}>
          <PlusIcon />
          Add
        </Button>
      </div>
      <p aria-live="polite" className="mt-2 font-semibold text-destructive empty:hidden">
        {error}
      </p>
    </form>
  )
}

function ItemRow({
  uid,
  listId,
  item,
  ref,
}: {
  uid: string
  listId: string
  item: TodoItem
  ref?: React.Ref<HTMLLIElement>
}) {
  const update = useUpdateItem(uid, listId)
  const remove = useDeleteItem(uid, listId)
  const [draft, setDraft] = useState<string | null>(null)
  // Stops the blur that follows Escape or Enter from saving a second time.
  const editing = useRef(false)

  function finish(save: boolean) {
    if (!editing.current) return
    editing.current = false
    const next = draft?.trim()
    if (save && next && next !== item.text) update.mutate({ id: item.id, text: next })
    setDraft(null)
  }

  function startEditing() {
    editing.current = true
    setDraft(item.text)
  }

  return (
    <motion.li
      ref={ref}
      layout="position"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 500, damping: 38 }}
      className="flex items-center gap-1 border-b border-border last:border-b-0"
    >
      <Tick
        done={item.done}
        label={item.done ? `Mark “${item.text}” as not done` : `Mark “${item.text}” as done`}
        onToggle={() => update.mutate({ id: item.id, done: !item.done })}
      />
      {draft === null ? (
        <>
          <span
            onDoubleClick={startEditing}
            className="min-w-0 flex-1 py-3 text-lg font-semibold"
          >
            <StruckText done={item.done}>{item.text}</StruckText>
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Edit “${item.text}”`}
            onClick={startEditing}
          >
            <PencilIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Delete “${item.text}”`}
            onClick={() => remove.mutate({ id: item.id })}
          >
            <Trash2Icon />
          </Button>
        </>
      ) : (
        <form
          className="flex min-w-0 flex-1 gap-2 py-1"
          onSubmit={(event) => {
            event.preventDefault()
            finish(true)
          }}
        >
          <Input
            autoFocus
            aria-label="Item text"
            enterKeyHint="done"
            value={draft}
            maxLength={ITEM_TEXT_MAX}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => finish(true)}
            onKeyDown={(e) => e.key === 'Escape' && finish(false)}
          />
          <Button type="submit">Save</Button>
        </form>
      )}
    </motion.li>
  )
}
