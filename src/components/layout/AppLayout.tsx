import { Outlet, ScrollRestoration } from 'react-router'

import { BottomTabBar } from './BottomTabBar'

export function AppLayout() {
  return (
    <>
      <main className="pt-seguro mx-auto min-h-dvh max-w-md px-5 pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
        <Outlet />
      </main>
      <BottomTabBar />
      <ScrollRestoration />
    </>
  )
}
