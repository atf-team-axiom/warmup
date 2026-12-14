import { EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LIST_NAME_MAX, useDeleteList, useRenameList, type TodoList } from '@/lib/data'

/** Rename and delete for one list, each behind its own dialog. */
export function ListMenu({
  uid,
  list,
  onDeleted,
}: {
  uid: string
  list: TodoList
  onDeleted?: () => void
}) {
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null)
  const [name, setName] = useState(list.name)
  const [error, setError] = useState('')
  const rename = useRenameList(uid)
  const remove = useDeleteList(uid)

  function submitRename(event: FormEvent) {
    event.preventDefault()
    const next = name.trim()
    if (!next) return setError('Give the list a name.')
    if (next !== list.name) rename.mutate({ id: list.id, name: next })
    setDialog(null)
  }

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={`Options for ${list.name}`}>
            <EllipsisIcon className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() => {
              setName(list.name)
              setError('')
              setDialog('rename')
            }}
          >
            <PencilIcon />
            Rename list
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => setDialog('delete')}>
            <Trash2Icon />
            Delete list
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === 'rename'} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent>
          <form onSubmit={submitRename} noValidate className="grid gap-4">
            <DialogHeader>
              <DialogTitle>Rename list</DialogTitle>
              <DialogDescription className="sr-only">Enter a new name.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor={`rename-${list.id}`}>List name</Label>
              <Input
                id={`rename-${list.id}`}
                value={name}
                maxLength={LIST_NAME_MAX}
                aria-invalid={Boolean(error)}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
              />
              {error && <p className="font-semibold text-destructive">{error}</p>}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === 'delete'} onOpenChange={(open) => !open && setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="[overflow-wrap:anywhere]">
              Delete “{list.name}”?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The list and everything on it will be gone for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep list</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                remove.mutate({ id: list.id })
                onDeleted?.()
              }}
            >
              Delete list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
