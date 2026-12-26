import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { defaultSiteContent, type Institute, type Leader, type Project, type SiteContentData } from '@/data'

const BOOT_SESSION_KEY = 'delta-boot-verified-v2'
const STATIC_FALLBACK_KEY = 'delta-static-preview-cache-v2'
const SYNC_CHANNEL = 'delta-live-sync-v2'

interface SiteDataContextValue {
  data: SiteContentData
  contentReady: boolean
  isCustomized: boolean
  bootActive: boolean
  completeBoot: () => void
  replayBoot: () => void
  refreshFromServer: () => Promise<void>
  applyLiveContentUpdate: (nextData: SiteContentData, customized?: boolean) => void
  getInstituteBySlug: (slug?: string) => Institute | undefined
  getLeaderBySlug: (slug?: string) => Leader | undefined
  getLeaderByInstituteSlug: (instituteSlug?: string) => Leader | undefined
  getProjectById: (id?: string) => Project | undefined
  getProjectsByInstituteSlug: (instituteSlug: string) => Project[]
  getProjectsByLeaderSlug: (leadSlug: string) => Project[]
}

const SiteDataContext = createContext<SiteDataContextValue | null>(null)

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<SiteContentData>(() => {
    try {
      const cached = localStorage.getItem(STATIC_FALLBACK_KEY)
      if (cached) {
        const parsed = JSON.parse(cached) as SiteContentData
        if (parsed && parsed.meta && Array.isArray(parsed.institutes)) {
          return parsed
        }
      }
    } catch {
      // ignore storage access issues
    }
    return defaultSiteContent
  })

  const [isCustomized, setIsCustomized] = useState(false)
  const [contentReady, setContentReady] = useState(false)
  const [bootActive, setBootActive] = useState<boolean>(() => {
    try {
      if (window.location.pathname.startsWith('/delta-vault')) return false
      return sessionStorage.getItem(BOOT_SESSION_KEY) !== '1'
    } catch {
      return true
    }
  })

  // A save or reset supersedes any public read already in flight.
  const revision = useRef(0)
  const refreshFromServer = useCallback(async (signal?: AbortSignal) => {
    const requestRevision = ++revision.current
    try {
      const res = await fetch('/api/content', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal,
      })
      if (!res.ok) return
      const json = (await res.json()) as {
        customized?: boolean
        content?: SiteContentData | null
      }
      if (signal?.aborted || requestRevision !== revision.current) return
      if (json.customized && json.content) {
        setData(json.content)
        setIsCustomized(true)
        try {
          localStorage.setItem(STATIC_FALLBACK_KEY, JSON.stringify(json.content))
        } catch {
          // ignore quota error
        }
      } else if (json.customized === false) {
        setData(defaultSiteContent)
        setIsCustomized(false)
        try {
          localStorage.removeItem(STATIC_FALLBACK_KEY)
        } catch {
          // ignore
        }
      }
    } catch {
      // Static-only deployment without Node API: keep local/default dataset
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 8000)
    let active = true
    void refreshFromServer(controller.signal).finally(() => {
      window.clearTimeout(timeout)
      if (active) setContentReady(true)
    })
    return () => {
      active = false
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [refreshFromServer])

  // Real-time cross-tab synchronization via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const bc = new BroadcastChannel(SYNC_CHANNEL)
    bc.onmessage = (ev) => {
      const msg = ev.data as { type?: string; content?: SiteContentData | null }
      if (msg?.type === 'CONTENT_SYNC') {
        revision.current++
        if (msg.content) {
          setData(msg.content)
          setIsCustomized(true)
        } else {
          setData(defaultSiteContent)
          setIsCustomized(false)
        }
      }
    }
    return () => bc.close()
  }, [])

  const applyLiveContentUpdate = useCallback(
    (nextData: SiteContentData, customized = true) => {
      revision.current++
      setData(nextData)
      setIsCustomized(customized)
      try {
        if (customized) {
          localStorage.setItem(STATIC_FALLBACK_KEY, JSON.stringify(nextData))
        } else {
          localStorage.removeItem(STATIC_FALLBACK_KEY)
        }
      } catch {
        // A full or unavailable cache must not prevent live updates.
      }
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel(SYNC_CHANNEL)
          bc.postMessage({
            type: 'CONTENT_SYNC',
            content: customized ? nextData : null,
          })
          bc.close()
        }
      } catch {
        // ignore
      }
    },
    []
  )

  const completeBoot = useCallback(() => {
    setBootActive(false)
    try {
      sessionStorage.setItem(BOOT_SESSION_KEY, '1')
    } catch {
      // ignore
    }
  }, [])

  const replayBoot = useCallback(() => {
    try {
      sessionStorage.removeItem(BOOT_SESSION_KEY)
    } catch {
      // ignore
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    setBootActive(true)
  }, [])

  const helpers = useMemo(() => {
    const getInstituteBySlug = (slug?: string) =>
      data.institutes.find((inst) => inst.slug === slug)
    const getLeaderBySlug = (slug?: string) =>
      data.personnel.find((p) => p.slug === slug || p.id === slug)
    const getLeaderByInstituteSlug = (instituteSlug?: string) =>
      data.personnel.find((p) => p.instituteSlug === instituteSlug)
    const getProjectById = (id?: string) => data.projects.find((p) => p.id === id)
    const getProjectsByInstituteSlug = (instituteSlug: string) =>
      data.projects.filter((p) => p.instituteSlug === instituteSlug)
    const getProjectsByLeaderSlug = (leadSlug: string) =>
      data.projects.filter((p) => p.leadSlug === leadSlug)

    return {
      getInstituteBySlug,
      getLeaderBySlug,
      getLeaderByInstituteSlug,
      getProjectById,
      getProjectsByInstituteSlug,
      getProjectsByLeaderSlug,
    }
  }, [data])

  const value = useMemo<SiteDataContextValue>(
    () => ({
      data,
      contentReady,
      isCustomized,
      bootActive,
      completeBoot,
      replayBoot,
      refreshFromServer,
      applyLiveContentUpdate,
      ...helpers,
    }),
    [data, contentReady, isCustomized, bootActive, completeBoot, replayBoot, refreshFromServer, applyLiveContentUpdate, helpers]
  )

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>
}

export function useSiteData(): SiteDataContextValue {
  const ctx = useContext(SiteDataContext)
  if (!ctx) throw new Error('useSiteData must be used inside SiteDataProvider')
  return ctx
}
