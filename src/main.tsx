import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import './app/theme.css'
import './app/global.css'

/**
 * DEV ONLY (see src/db/seed.ts):
 * - `?seed` fills the database with a demo day.
 * - `?due` (or `?due=N`) makes the next feed due in 1 (or N) minutes, to test the S14 alert.
 */
async function seedIfAsked(): Promise<void> {
  if (!import.meta.env.DEV) return
  const url = new URL(window.location.href)
  const { searchParams } = url
  if (!searchParams.has('seed') && !searchParams.has('due')) return
  const { seedDemoDay, makeFeedDueSoon } = await import('./db/seed')
  if (searchParams.has('seed')) await seedDemoDay()
  if (searchParams.has('due')) await makeFeedDueSoon(Number(searchParams.get('due')) || 1)
  searchParams.delete('seed')
  searchParams.delete('due')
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
