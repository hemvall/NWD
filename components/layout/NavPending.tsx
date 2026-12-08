'use client'

import { useLinkStatus } from 'next/link'

/** In-link status follows Next's actual pending state; no artificial timers. */
export default function NavPending() {
  const { pending } = useLinkStatus()

  return (
    <span
      aria-hidden="true"
      className={'nav-pending-dot ' + (pending ? 'nav-pending-dot-active' : '')}
    />
  )
}
