import '@testing-library/jest-dom/vitest'
// IndexedDB en memoria para los tests (en el navegador se usa la real).
import 'fake-indexeddb/auto'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => cleanup())
