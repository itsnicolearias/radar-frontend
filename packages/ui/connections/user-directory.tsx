"use client"

import { Search, X } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useUserDirectory } from "@radar/features/connection/use-user-directory"
import type { IUserProfilePreview } from "@radar/types"
import type { UserDirectoryCopy } from "./user-directory-copy"

export function UserDirectory({ children, labels, onSelect }: {
  children: ReactNode
  labels: UserDirectoryCopy
  onSelect: (user: IUserProfilePreview) => void
}) {
  const [open, setOpen] = useState(false)
  const search = useUserDirectory(open)
  const close = () => {
    search.changeQuery("")
    setOpen(false)
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-2">
        {open && (
          <input
            autoFocus
            type="search"
            autoComplete="off"
            aria-label={labels.open}
            placeholder={labels.placeholder}
            value={search.query}
            onChange={(event) => search.changeQuery(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Escape") close() }}
            className="min-w-0 flex-1 rounded-full border border-[#00FFB3]/30 bg-[#1A1A1A] px-4 py-2.5 text-white focus:outline-[#1DE3F2]"
          />
        )}
        <button
          type="button"
          onClick={open ? close : () => setOpen(true)}
          aria-label={open ? labels.close : labels.open}
          aria-expanded={open}
          className="ml-auto grid size-11 place-content-center rounded-full border border-[#00FFB3]/40 text-[#1DE3F2]"
        >
          {open ? <X size={19} /> : <Search size={19} />}
        </button>
      </div>

      {open && search.searching ? (
        <div className="space-y-2">
          {search.users.map((user) => {
            const name = user.displayName?.trim() || user.username || labels.unnamed
            return (
              <button
                key={user.userId}
                type="button"
                onClick={() => onSelect(user)}
                className="flex w-full items-center gap-3 rounded-xl border border-[#00FFB3]/15 bg-[#1A1A1A] p-3 text-left"
              >
                <span className="grid size-10 shrink-0 place-content-center overflow-hidden rounded-full bg-[#197387] font-semibold text-white">
                  {user.Profile?.photoUrl ? <img className="size-10 object-cover" src={user.Profile.photoUrl} alt="" /> : name[0]?.toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-white">{name}</span>
                  <span className="block truncate text-sm text-[#1DE3F2]">@{user.username}</span>
                </span>
              </button>
            )
          })}
          {search.isLoading && <p role="status" className="text-sm text-white/70">{labels.loading}</p>}
          {!search.isLoading && !search.error && search.users.length === 0 && (
            <p role="status" className="text-sm text-white/70">{labels.empty}</p>
          )}
          {search.error && <p role="alert" className="text-sm text-white/70">{labels.error}</p>}
          {(search.error || search.hasMore) && (
            <button type="button" onClick={search.error ? search.retry : search.loadMore} className="px-2 py-2 text-sm font-semibold text-[#1DE3F2]">
              {search.error ? labels.retry : labels.more}
            </button>
          )}
        </div>
      ) : children}
    </>
  )
}
