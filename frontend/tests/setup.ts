import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { makeApiHandlers } from './mocks/handlers'
import { server } from './mocks/server'

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => server.resetHandlers(...makeApiHandlers()))
afterEach(() => {
  cleanup()
  localStorage.clear()
  history.replaceState(null, '', '/')
  server.resetHandlers()
})
afterAll(() => server.close())
