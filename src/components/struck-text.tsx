import { cn } from 'cn'

/** Text with a marker line that sweeps across every wrapped line when done. */
export function StruckText({ done, children }: { done: boolean; children: string }) {
  return (
    <span
      className={cn(
        'box-decoration-clone bg-linear-to-r from-current to-current bg-[position:0_55%] bg-no-repeat transition-[background-size,color] duration-300 [overflow-wrap:anywhere]',
        done ? 'bg-[length:100%_2.5px] text-muted-foreground' : 'bg-[length:0%_2.5px]',
      )}
    >
      {children}
    </span>
  )
}
