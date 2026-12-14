import { Button } from '@/components/ui/button'

export function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <div role="alert" className="paper grid justify-items-center gap-3 p-6 text-center">
      <p className="font-bold">Couldn’t load {what}. Check your connection.</p>
      <Button onClick={onRetry}>Try again</Button>
    </div>
  )
}
