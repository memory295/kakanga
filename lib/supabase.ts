import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const REQUEST_TIMEOUT_MS = 15000

const fetchWithTimeout: typeof fetch = async (input, init) => {
  const externalSignal = init?.signal
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort()
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(), { once: true })
    }
  }

  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } catch (error) {
    if ((error as any)?.name === 'AbortError' && !externalSignal?.aborted) {
      throw new Error(`Supabase request timed out after ${REQUEST_TIMEOUT_MS / 1000}s`)
    }
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

// Do not throw in browser; log a warning so UI can render
if (typeof window !== 'undefined' && (!supabaseUrl || !supabaseAnonKey)) {
  // eslint-disable-next-line no-console
  console.warn('Supabase env missing: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

const authLocks = new Map<string, Promise<unknown>>()

const localAuthLock = async <R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> => {
  const previous = authLocks.get(name) ?? Promise.resolve()
  const next = previous.then(fn, fn)
  authLocks.set(name, next)
  try {
    return await next
  } finally {
    if (authLocks.get(name) === next) authLocks.delete(name)
  }
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    lock: localAuthLock,
  },
  db: {
    schema: 'public',
  },
  global: {
    fetch: fetchWithTimeout,
  },
})

export default supabase