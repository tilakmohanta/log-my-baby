import { render } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { routes } from '../app/routes'

export function renderRoutes(initialPath: string) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  const utils = render(<RouterProvider router={router} />)
  return { router, ...utils }
}
