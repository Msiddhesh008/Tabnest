import { forwardRef, type ComponentProps } from 'react'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { cn } from '@/utils/cn'

interface SearchInputProps extends ComponentProps<'input'> {
  containerClassName?: string
}

/** Reusable search field with leading icon. */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  function SearchInput({ className, containerClassName, ...props }, ref) {
    return (
      <div className={cn('relative', containerClassName)}>
        <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-9 items-center justify-center">
          <Search
            className="block h-4 w-4 shrink-0 translate-x-[1px] translate-y-[2px] text-muted-foreground"
            aria-hidden
          />
        </span>
        <Input
          ref={ref}
          className={cn(
            'pl-9 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/50',
            className,
          )}
          {...props}
        />
      </div>
    )
  },
)
