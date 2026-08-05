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
        <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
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
