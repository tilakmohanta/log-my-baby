import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './app/theme.css'
import './app/global.css'

/** DEV ONLY: `?seed` fills the database with a demo day (see src/db/seed.ts). */
async function seedIfAsked(): Promise<void> {
  if (!import.meta.env.DEV) return
  const url = new URL(window.location.href)
  if (!url.searchParams.has('seed')) return
  const { seedDemoDay } = await import('./db/seed')
  await seedDemoDay()
  url.searchParams.delete('seed')
  window.history.replaceState(null, '', url)
}

void seedIfAsked()
  .catch((error: unknown) => console.error('Seeding failed', error))
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
