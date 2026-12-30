import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "border-white/25 bg-white/10 text-white scheme-dark file:text-white placeholder:text-white/60 selection:bg-white selection:text-slate-900 flex h-9 w-full min-w-0 rounded-md border px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "focus-visible:border-white focus-visible:ring-white/30 focus-visible:ring-[3px]",
        "aria-invalid:border-red-300 aria-invalid:ring-red-300/30",
        className
      )}
      {...props}
    />
  )
}

export { Input }
