import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-white/25 bg-white/10 px-3 py-2 text-base text-white shadow-xs transition-[color,box-shadow] scheme-dark outline-none selection:bg-white selection:text-slate-900 placeholder:text-white/60 focus-visible:border-white focus-visible:ring-[3px] focus-visible:ring-white/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-300 aria-invalid:ring-red-300/30 md:text-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea } 