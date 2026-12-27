import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  defaultSiteContent,
  type Leader,
  type ProjectStatus,
  type SiteContentData,
  type SocialPlatformId,
} from '@/data'
import { useSiteData } from '@/context/SiteDataContext'
import { VaultEntrance } from '@/components/VaultEntrance'
import { LockIcon } from '@/components/Icons'
import { MessageInbox } from '@/components/messages/MessageInbox'

type VaultTab = 'meta' | 'institutes' | 'personnel' | 'projects' | 'showcase' | 'contact_security' | 'messages'

interface AuditEntry {
  ts: string
  event: string
  ip: string
  detail: string
}

const SOCIAL_PLATFORMS: SocialPlatformId[] = [
  'github',
  'bilibili',
  'x',
  'linkedin',
  'weibo',
  'scholar',
  'website',
]

const PROJECT_STATUSES: ProjectStatus[] = ['研发中', '验证中', '绝密', '已归档', '待立项']

function linesToArray(text: string): string[] {
  // Preserve spaces and the unfinished last line until the field loses focus.
  return text === '' ? [] : text.split('\n')
}

export function AdminVaultPage() {
  const { applyLiveContentUpdate } = useSiteData()

  const [checkingSession, setCheckingSession] = useState(true)
  const [authenticated, setAuthenticated] = useState(false)
  const [csrfToken, setCsrfToken] = useState('')
  const [expiresAt, setExpiresAt] = useState<number | null>(null)

  // Login state
  const [loginReady, setLoginReady] = useState(false)
  const passphraseRef = useRef<HTMLInputElement>(null)
  const [passphrase, setPassphrase] = useState('')
  const [loginError, setLoginError] = useState('')
  const [loginLoading, setLoginLoading] = useState(false)

  // Draft editor state
  const [draft, setDraft] = useState<SiteContentData>(() => structuredClone(defaultSiteContent))
  const [activeTab, setActiveTab] = useState<VaultTab>('meta')
  const [selectedInstIdx, setSelectedInstIdx] = useState(0)
  const [selectedLeaderIdx, setSelectedLeaderIdx] = useState(0)
  const [statusToast, setStatusToast] = useState<{ tone: 'ok' | 'err'; msg: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([])

  // Passphrase rotation state
  const [currentKeyInput, setCurrentKeyInput] = useState('')
  const [newKeyInput, setNewKeyInput] = useState('')

  const notify = (tone: 'ok' | 'err', msg: string) => {
    setStatusToast({ tone, msg })
    window.setTimeout(() => setStatusToast(null), 3200)
  }

  useEffect(() => {
    if (loginReady && !authenticated) passphraseRef.current?.focus({ preventScroll: true })
  }, [loginReady, authenticated])

  // Check existing server session on mount
  useEffect(() => {
    let cancelled = false
    const check = async () => {
      try {
        const res = await fetch('/api/vault/session', { cache: 'no-store' })
        if (!res.ok) throw new Error('API unavailable')
        const json = (await res.json()) as {
          authenticated?: boolean
          csrfToken?: string
          expiresAt?: number
        }
        if (cancelled) return
        if (json.authenticated && json.csrfToken) {
          await loadUnredactedVaultContent()
          if (cancelled) return
          setAuthenticated(true)
          setCsrfToken(json.csrfToken)
          setExpiresAt(json.expiresAt ?? null)
        }
      } catch {
        if (!cancelled) setLoginError('无法连接管理服务或读取数据。请确认 Node 服务已启动，再刷新页面。')
      } finally {
        if (!cancelled) setCheckingSession(false)
      }
    }
    void check()
    return () => {
      cancelled = true
    }
  }, [])

  const loadUnredactedVaultContent = async () => {
    const res = await fetch('/api/vault/content', { cache: 'no-store' })
    if (!res.ok) throw new Error('Vault unavailable')
    const json = (await res.json()) as {
      customized?: boolean
      content?: SiteContentData | null
      auditLogs?: AuditEntry[]
    }
    if (!json.content && json.customized !== false) throw new Error('Missing vault content')
    setDraft(json.content ?? structuredClone(defaultSiteContent))
    setAuditLogs(json.auditLogs ?? [])
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    if (!loginReady || loginLoading) return
    setLoginError('')
    setLoginLoading(true)

    try {
      const res = await fetch('/api/vault/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase }),
      })
      const json = (await res.json()) as {
        authenticated?: boolean
        csrfToken?: string
        expiresAt?: number
        error?: string
      }
      if (!res.ok || !json.authenticated || !json.csrfToken) {
        setLoginError(json.error || '身份验证失败')
        return
      }
      setPassphrase('')
      await loadUnredactedVaultContent()
      setAuthenticated(true)
      setCsrfToken(json.csrfToken)
      setExpiresAt(json.expiresAt ?? null)
    } catch {
      setLoginError('无法登录或读取后台数据，请检查服务后重试。')
    } finally {
      setLoginLoading(false)
    }
  }

  const handleLogout = async () => {
    const res = await fetch('/api/vault/logout', {
      method: 'POST',
      headers: { 'X-Delta-CSRF': csrfToken },
    }).catch(() => null)
    if (!res?.ok && res?.status !== 401) setLoginError('服务未确认退出，请恢复连接后再次退出。')
    setLoginReady(true)
    setAuthenticated(false)
    setCsrfToken('')
    setDraft(structuredClone(defaultSiteContent))
    setCurrentKeyInput('')
    setNewKeyInput('')
    setAuditLogs([])
  }

  const handleSaveAll = async (summary = 'Admin live update') => {
    setSaving(true)
    try {
      const res = await fetch('/api/vault/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Delta-CSRF': csrfToken,
        },
        body: JSON.stringify({ content: draft, summary }),
      })
      const json = (await res.json()) as {
        ok?: boolean
        content?: SiteContentData
        publicContent?: SiteContentData
        auditLogs?: AuditEntry[]
        error?: string
      }
      if (!res.ok || !json.ok) {
        notify('err', json.error || '加密写入失败')
        setSaving(false)
        return
      }
      if (json.content) setDraft(json.content)
      if (json.publicContent) applyLiveContentUpdate(json.publicContent, true)
      if (json.auditLogs) setAuditLogs(json.auditLogs)
      notify('ok', '✓ 已通过 AES-256-GCM 加密落盘并实时同步至全站页面')
    } catch {
      notify('err', '网络请求异常，请检查后台服务状态')
    } finally {
      setSaving(false)
    }
  }

  const handleFactoryReset = async () => {
    if (!window.confirm('确认恢复出厂默认占位数据？当前自定义修改将被清空。')) return
    try {
      const res = await fetch('/api/vault/reset', {
        method: 'POST',
        headers: { 'X-Delta-CSRF': csrfToken },
      })
      if (!res.ok) {
        notify('err', '重置请求未通过安全核验')
        return
      }
      const json = (await res.json()) as { auditLogs?: AuditEntry[] }
      if (json.auditLogs) setAuditLogs(json.auditLogs)
    } catch {
      notify('err', '未能确认重置结果，请检查后台服务状态')
      return
    }
    const fresh = structuredClone(defaultSiteContent)
    setDraft(fresh)
    applyLiveContentUpdate(fresh, false)
    notify('ok', '已恢复全站默认种子数据')
  }

  const handleRotatePassphrase = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/vault/rotate-key', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Delta-CSRF': csrfToken,
        },
        body: JSON.stringify({
          currentPassphrase: currentKeyInput,
          newPassphrase: newKeyInput,
        }),
      })
      const json = (await res.json()) as { ok?: boolean; error?: string; auditLogs?: AuditEntry[] }
      if (!res.ok || !json.ok) {
        notify('err', json.error || '主口令轮换失败')
        return
      }
      setCurrentKeyInput('')
      setNewKeyInput('')
      if (json.auditLogs) setAuditLogs(json.auditLogs)
      notify('ok', '✓ 管理员主口令已完成 600,000 次 PBKDF2-SHA512 重哈希轮换')
    } catch {
      notify('err', '未能确认口令轮换结果，请检查后台服务状态')
    }
  }

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `delta-site-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleExportTypeScript = () => {
    const publicSafe = JSON.parse(JSON.stringify(draft)) as SiteContentData
    publicSafe.personnel.forEach((p: Leader) => delete p.privateAdminNote)
    const code = `import type { SiteContentData } from './types'\n\nexport const defaultSiteContent: SiteContentData = ${JSON.stringify(publicSafe, null, 2)}\n`
    const blob = new Blob([code], { type: 'text/typescript;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'siteDefaultData.ts'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen">
        <div role="status" className="fixed inset-0 z-[120] flex items-center justify-center bg-[#06080E] font-mono text-xs text-klein-ice">
          正在检查管理员会话…
        </div>
      </div>
    )
  }

  /* ==========================================================================
   * LOCKED GATEWAY SCREEN
   * ========================================================================== */
  if (!authenticated) {
    return (
      <VaultEntrance ready={loginReady} setReady={setLoginReady}>
        <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4 font-mono text-[11px] tracking-[0.13em] text-[#c5cfdf]">
          <span className="inline-flex items-center gap-2">
            <LockIcon className="h-4 w-4 text-[#90b8ff]" /> DELTA VAULT
          </span>
          <button
            type="button"
            disabled={!loginReady || loginLoading}
            onClick={() => setLoginReady(false)}
            className="py-1 text-white/65 hover:text-white"
          >
            ↻ 重播开屏
          </button>
        </div>
        <h1 className="mt-6 font-serif text-[28px] font-semibold text-white">管理员安全核验</h1>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="vault-passphrase"
              className="block text-sm text-white/75"
            >
              管理员主口令
            </label>
            <input
              ref={passphraseRef}
              id="vault-passphrase"
              type="password"
              disabled={!loginReady}
              required
              autoComplete="current-password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="输入管理员主口令"
              className="mt-2 h-12 w-full rounded-md border border-white/25 bg-black/60 px-4 text-base text-white focus:border-[#85A9FF] focus:outline-none"
            />
          </div>

          {loginError && (
            <div role="alert" className="rounded-xl border border-ember/40 bg-ember/10 px-3.5 py-2.5 font-mono text-xs text-ember">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={!loginReady || loginLoading}
            className="tl-btn tl-btn--primary w-full disabled:opacity-50"
          >
            {loginLoading ? '正在核验…' : '解锁加密管理后台'}
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-white/60">
          连续 5 次验证失败后，此 IP 将暂停登录 10 分钟。
        </p>
      </VaultEntrance>
    )
  }

  const currentInst = draft.institutes[selectedInstIdx] ?? draft.institutes[0]
  const currentLeader = draft.personnel[selectedLeaderIdx] ?? draft.personnel[0]

  /* ==========================================================================
   * UNLOCKED LIVE CONTENT MANAGEMENT CONSOLE
   * ========================================================================== */
  return (
    <div className="min-h-screen pt-24 pb-24">
      <div className="tl-wrap tl-wrap--wide">
        {/* Top Command Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#101420] p-6 ring-1 ring-white/[0.08]">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-[#B8CEFF]">
              <span className="live-dot" />
              <span>
                DELTA ENCRYPTED VAULT · AES-256-GCM LIVE SERVER
              </span>
              {expiresAt && (
                <span className="text-white/45">
                  · 会话有效至 {new Date(expiresAt).toLocaleTimeString()}
                </span>
              )}
            </div>
            <h1 className="mt-1.5 font-display text-2xl font-medium tracking-tight text-[#F2F4F8]">
              全站内容实时管理与安全审计中心
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/"
              target="_blank"
              className="tl-btn tl-btn--sm tl-btn--ghost"
            >
              新标签预览前台 ↗
            </Link>
            {activeTab !== 'messages' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveAll(`Updated ${activeTab}`)}
                className="tl-btn tl-btn--sm tl-btn--primary disabled:opacity-50"
              >
                {saving ? '加密保存中...' : '加密保存并实时同步全站'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="tl-btn tl-btn--sm tl-btn--ghost hover:text-ember"
            >
              安全锁定退出
            </button>
          </div>
        </div>

        {/* Toast Feedback */}
        {statusToast && (
          <div
            className={`mt-4 rounded-xl border px-4 py-3 font-mono text-xs ${
              statusToast.tone === 'ok'
                ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200'
                : 'border-ember/50 bg-ember/15 text-ember'
            }`}
          >
            {statusToast.msg}
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['meta', '01 · 首屏与中心介绍'],
              ['institutes', '02 · 六大研究院与武装力量'],
              ['personnel', '03 · 六位负责人档案'],
              ['projects', '04 · 科研项目'],
              ['showcase', '05 · 重点课题展位'],
              ['contact_security', '06 · 合作页与安全中心'],
              ['messages', '07 · 访客留言'],
            ] as [VaultTab, string][]
          ).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`tl-filter ${activeTab === tabKey ? 'is-active' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>

        {activeTab === 'messages' && <MessageInbox csrfToken={csrfToken} />}

        {/* ================= TAB 1: META & AXIOMS ================= */}
        {activeTab === 'meta' && (
          <div className="mt-6 space-y-6 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-ice">
              品牌、16:9 首屏与中心宣言设置
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <FieldInput
                label="机构中文名称"
                value={draft.meta.brandZh}
                onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, brandZh: v } })}
              />
              <FieldInput
                label="机构英文名称"
                value={draft.meta.brandEn}
                onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, brandEn: v } })}
              />
              <FieldInput
                label="首屏主标题（使用 | 分行触发逐行遮罩字效）"
                value={draft.meta.heroSplitTitle}
                onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, heroSplitTitle: v } })}
              />
              <FieldInput
                label="首屏状态徽章"
                value={draft.meta.heroBadge}
                onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, heroBadge: v } })}
              />
              <FieldInput
                label="首屏英文副标题"
                value={draft.meta.heroSubtitleEn}
                onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, heroSubtitleEn: v } })}
              />
              <FieldInput
                label="中心介绍大标题（支持 | 分行）"
                value={draft.meta.centerIntroTitle}
                onChange={(v) =>
                  setDraft({ ...draft, meta: { ...draft.meta, centerIntroTitle: v } })
                }
              />
            </div>

            <FieldTextarea
              label="首屏导语简介"
              rows={3}
              value={draft.meta.heroLead}
              onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, heroLead: v } })}
            />

            <FieldTextarea
              label="滚动逐词点亮宣言（以空格分词，随滚动逐词点亮）"
              rows={3}
              value={draft.meta.manifestoScrub}
              onChange={(v) => setDraft({ ...draft, meta: { ...draft.meta, manifestoScrub: v } })}
            />

            <FieldTextarea
              label="克莱因蓝滚动缎带词条（每行一条）"
              rows={4}
              value={draft.meta.ribbonItems}
              onChange={(v) =>
                setDraft({ ...draft, meta: { ...draft.meta, ribbonItems: linesToArray(v) } })
              }
            />
          </div>
        )}

        {/* ================= TAB 2: SIX INSTITUTES ================= */}
        {activeTab === 'institutes' && currentInst && (
          <div className="mt-6 space-y-6 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              {draft.institutes.map((inst, idx) => (
                <button
                  key={inst.id}
                  type="button"
                  onClick={() => setSelectedInstIdx(idx)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
                    idx === selectedInstIdx
                      ? 'border-klein-ice bg-klein text-white'
                      : 'border-klein-vivid/25 bg-[#040B1E] text-ice-dim'
                  }`}
                >
                  0{idx + 1} · {inst.name}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FieldInput
                label="领域中文名称"
                value={currentInst.name}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, name: v }
                  setDraft({ ...draft, institutes: next })
                }}
              />
              <FieldInput
                label="领域英文名称"
                value={currentInst.nameEn}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, nameEn: v }
                  setDraft({ ...draft, institutes: next })
                }}
              />
              <FieldInput
                label="核心标语 Tagline"
                value={currentInst.tagline}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, tagline: v }
                  setDraft({ ...draft, institutes: next })
                }}
              />
              <FieldInput
                label="视觉配图路径 / URL"
                value={currentInst.image}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, image: v }
                  setDraft({ ...draft, institutes: next })
                }}
              />
              <FieldInput
                label="扇区坐标编号"
                value={currentInst.coordinates}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, coordinates: v }
                  setDraft({ ...draft, institutes: next })
                }}
              />
            </div>

            <FieldTextarea
              label="院所详细介绍"
              rows={3}
              value={currentInst.description}
              onChange={(v) => {
                const next = [...draft.institutes]
                next[selectedInstIdx] = { ...currentInst, description: v }
                setDraft({ ...draft, institutes: next })
              }}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FieldTextarea
                label="核心研究方向（每行一条）"
                rows={5}
                value={currentInst.directives}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, directives: linesToArray(v) }
                  setDraft({ ...draft, institutes: next })
                }}
              />
              <FieldTextarea
                label="实验与战备设施（每行一条）"
                rows={5}
                value={currentInst.facilities}
                onChange={(v) => {
                  const next = [...draft.institutes]
                  next[selectedInstIdx] = { ...currentInst, facilities: linesToArray(v) }
                  setDraft({ ...draft, institutes: next })
                }}
              />
            </div>
          </div>
        )}

        {/* ================= TAB 3: SIX LEADERS ================= */}
        {activeTab === 'personnel' && currentLeader && (
          <div className="mt-6 space-y-6 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6 sm:p-8">
            <div className="flex flex-wrap gap-2">
              {draft.personnel.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedLeaderIdx(idx)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
                    idx === selectedLeaderIdx
                      ? 'border-klein-ice bg-klein text-white'
                      : 'border-klein-vivid/25 bg-[#040B1E] text-ice-dim'
                  }`}
                >
                  0{idx + 1} · {p.name}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-klein-vivid/30 bg-[#040B1E] p-4">
              <div>
                <div className="text-sm font-semibold text-ice">身份加密脱敏保护开关</div>
                <div className="text-xs text-ice-muted">
                  开启时在首屏轮播与个人主页展示「IDENTITY ENCRYPTED」保密标识；关闭即可公开展示真实资料。
                </div>
              </div>
              <input
                type="checkbox"
                checked={currentLeader.isEncrypted}
                onChange={(e) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = {
                    ...currentLeader,
                    isEncrypted: e.target.checked,
                    clearanceLevel: e.target.checked ? 'REDACTED' : 'OMEGA',
                  }
                  setDraft({ ...draft, personnel: next })
                }}
                className="h-5 w-5 accent-klein-vivid"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <FieldInput
                label="负责人姓名 / 公开代号"
                value={currentLeader.name}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, name: v }
                  setDraft({ ...draft, personnel: next })
                }}
              />
              <FieldInput
                label="英文姓名 / 代号"
                value={currentLeader.nameEn}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, nameEn: v }
                  setDraft({ ...draft, personnel: next })
                }}
              />
              <FieldInput
                label="院所职务头衔"
                value={currentLeader.title}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, title: v }
                  setDraft({ ...draft, personnel: next })
                }}
              />
              <FieldInput
                label="照片图片路径 / URL（如 /images/directors/lan-yin.jpg）"
                value={currentLeader.portrait}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, portrait: v }
                  setDraft({ ...draft, personnel: next })
                }}
              />
            </div>

            <FieldInput
              label="一句话职责摘要（展示于研究院底部入口卡片）"
              value={currentLeader.summary}
              onChange={(v) => {
                const next = [...draft.personnel]
                next[selectedLeaderIdx] = { ...currentLeader, summary: v }
                setDraft({ ...draft, personnel: next })
              }}
            />

            <FieldTextarea
              label="个人履历综述 Dossier"
              rows={4}
              value={currentLeader.dossier}
              onChange={(v) => {
                const next = [...draft.personnel]
                next[selectedLeaderIdx] = { ...currentLeader, dossier: v }
                setDraft({ ...draft, personnel: next })
              }}
            />

            <div className="grid gap-4 md:grid-cols-3">
              <FieldTextarea
                label="学术背景（每行一条）"
                rows={4}
                value={currentLeader.academicBackground}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = {
                    ...currentLeader,
                    academicBackground: linesToArray(v),
                  }
                  setDraft({ ...draft, personnel: next })
                }}
              />
              <FieldTextarea
                label="主攻研究领域（每行一条）"
                rows={4}
                value={currentLeader.researchFocus}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, researchFocus: linesToArray(v) }
                  setDraft({ ...draft, personnel: next })
                }}
              />
              <FieldTextarea
                label="代表性成果（每行一条）"
                rows={4}
                value={currentLeader.achievements}
                onChange={(v) => {
                  const next = [...draft.personnel]
                  next[selectedLeaderIdx] = { ...currentLeader, achievements: linesToArray(v) }
                  setDraft({ ...draft, personnel: next })
                }}
              />
            </div>

            <FieldTextarea
              label="🔒 内部保密备忘（仅管理员后台加密存储可见，服务端对公开访客自动剥离）"
              rows={2}
              value={currentLeader.privateAdminNote || ''}
              onChange={(v) => {
                const next = [...draft.personnel]
                next[selectedLeaderIdx] = { ...currentLeader, privateAdminNote: v }
                setDraft({ ...draft, personnel: next })
              }}
            />
          </div>
        )}

        {/* ================= TAB 4: SCREEN 2 PROJECT CARDS ================= */}
        {activeTab === 'projects' && (
          <div className="mt-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-ice">
                科研项目卡片管理 ({draft.projects.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  const ids = new Set(draft.projects.map((project) => project.id))
                  let next = ids.size + 1
                  while (ids.has(`DLT-PRJ-${String(next).padStart(3, '0')}`)) next++
                  const num = String(next).padStart(3, '0')
                  setDraft({
                    ...draft,
                    projects: [
                      ...draft.projects,
                      {
                        id: `DLT-PRJ-${num}`,
                        name: `新增课题占位 ${num}`,
                        nameEn: `NEW PLACEHOLDER PROJECT ${num}`,
                        instituteId: 'inst-physics',
                        instituteSlug: 'physics',
                        leadSlug: 'lan-yin',
                        progress: 50,
                        status: '研发中',
                        featured: false,
                        isPlaceholder: true,
                        coverLabel: `SLOT-${num} // 新增课题缩略图占位`,
                        abstract: '在此填写新增科研课题摘要说明。',
                        telemetryLog: ['PHASE-01 // 立项初始化 — COMPLETED'],
                      },
                    ],
                  })
                }}
                className="pressable rounded-full bg-klein px-4 py-2 text-xs font-semibold text-white shadow-klein-glow"
              >
                + 新增项目卡片
              </button>
            </div>

            <p className="text-sm leading-relaxed text-white/65">
              首页展示 3 个项目，优先展示勾选项。同一优先级按列表顺序排列。
            </p>
            {draft.projects.map((proj, pIdx) => (
              <div
                key={pIdx}
                className="space-y-4 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-klein-vivid/15 pb-3">
                  <span className="font-mono text-xs text-klein-ice">
                    #{pIdx + 1} · {proj.id}
                  </span>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-white/80">
                    <input
                      type="checkbox"
                      checked={proj.featured}
                      onChange={(event) => {
                        const projects = [...draft.projects]
                        projects[pIdx] = { ...proj, featured: event.target.checked }
                        setDraft({ ...draft, projects })
                      }}
                    />
                    首页优先
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.projects.filter((_, i) => i !== pIdx)
                      setDraft({ ...draft, projects: next })
                    }}
                    className="font-mono text-xs text-ember hover:underline"
                  >
                    删除此卡片
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <FieldInput
                    label="项目编号 ID"
                    value={proj.id}
                    onChange={(v) => {
                      const next = [...draft.projects]
                      next[pIdx] = { ...proj, id: v }
                      setDraft({ ...draft, projects: next })
                    }}
                  />
                  <FieldInput
                    label="项目中文标题"
                    value={proj.name}
                    onChange={(v) => {
                      const next = [...draft.projects]
                      next[pIdx] = { ...proj, name: v }
                      setDraft({ ...draft, projects: next })
                    }}
                  />
                  <div>
                    <label className="block font-mono text-[11px] text-ice-muted">所属领域</label>
                    <select
                      value={proj.instituteSlug}
                      onChange={(e) => {
                        const slug = e.target.value
                        const inst = draft.institutes.find((i) => i.slug === slug)
                        const lead = draft.personnel.find((p) => p.instituteSlug === slug)
                        const next = [...draft.projects]
                        next[pIdx] = {
                          ...proj,
                          instituteSlug: slug,
                          instituteId: inst?.id || proj.instituteId,
                          leadSlug: lead?.slug || proj.leadSlug,
                        }
                        setDraft({ ...draft, projects: next })
                      }}
                      className="mt-1.5 h-10 w-full rounded-xl border border-klein-vivid/30 bg-[#030819] px-3 text-xs text-ice"
                    >
                      {draft.institutes.map((inst) => (
                        <option key={inst.id} value={inst.slug}>
                          {inst.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] text-ice-muted">状态标签</label>
                    <select
                      value={proj.status}
                      onChange={(e) => {
                        const next = [...draft.projects]
                        next[pIdx] = { ...proj, status: e.target.value as ProjectStatus }
                        setDraft({ ...draft, projects: next })
                      }}
                      className="mt-1.5 h-10 w-full rounded-xl border border-klein-vivid/30 bg-[#030819] px-3 text-xs text-ice"
                    >
                      {PROJECT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-mono text-[11px] text-ice-muted">
                      推进度 ({proj.progress}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={proj.progress}
                      onChange={(e) => {
                        const next = [...draft.projects]
                        next[pIdx] = { ...proj, progress: Number(e.target.value) }
                        setDraft({ ...draft, projects: next })
                      }}
                      className="mt-3 w-full accent-klein-vivid"
                    />
                  </div>

                  <FieldInput
                    label="缩略图槽位说明"
                    value={proj.coverLabel}
                    onChange={(v) => {
                      const next = [...draft.projects]
                      next[pIdx] = { ...proj, coverLabel: v }
                      setDraft({ ...draft, projects: next })
                    }}
                  />
                </div>

                <FieldTextarea
                  label="课题摘要"
                  rows={2}
                  value={proj.abstract}
                  onChange={(v) => {
                    const next = [...draft.projects]
                    next[pIdx] = { ...proj, abstract: v }
                    setDraft({ ...draft, projects: next })
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ================= TAB 5: SCREEN 3 PLACEHOLDER SHOWCASE ================= */}
        {activeTab === 'showcase' && (
          <div className="mt-6 space-y-6">
            {draft.showcasePlaceholders.map((slot, sIdx) => (
              <div
                key={slot.id}
                className="space-y-4 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6 sm:p-8"
              >
                <div className="font-mono text-xs text-klein-ice">
                  课题展位 #{sIdx + 1}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <FieldInput
                    label="展位标题"
                    value={slot.title}
                    onChange={(v) => {
                      const next = [...draft.showcasePlaceholders]
                      next[sIdx] = { ...slot, title: v }
                      setDraft({ ...draft, showcasePlaceholders: next })
                    }}
                  />
                  <FieldInput
                      label="指标说明标签"
                    value={slot.badge}
                    onChange={(v) => {
                      const next = [...draft.showcasePlaceholders]
                      next[sIdx] = { ...slot, badge: v }
                      setDraft({ ...draft, showcasePlaceholders: next })
                    }}
                  />
                  <FieldInput
                      label="补充说明标题（选填）"
                    value={slot.visualPlaceholderLabel}
                    onChange={(v) => {
                      const next = [...draft.showcasePlaceholders]
                      next[sIdx] = { ...slot, visualPlaceholderLabel: v }
                      setDraft({ ...draft, showcasePlaceholders: next })
                    }}
                  />
                  <FieldInput
                      label="补充说明正文（选填）"
                    value={slot.visualHint}
                    onChange={(v) => {
                      const next = [...draft.showcasePlaceholders]
                      next[sIdx] = { ...slot, visualHint: v }
                      setDraft({ ...draft, showcasePlaceholders: next })
                    }}
                  />
                </div>
                <FieldTextarea
                  label="展位简介"
                  rows={2}
                  value={slot.summary}
                  onChange={(v) => {
                    const next = [...draft.showcasePlaceholders]
                    next[sIdx] = { ...slot, summary: v }
                    setDraft({ ...draft, showcasePlaceholders: next })
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ================= TAB 6: CONTACT, SOCIALS & SECURITY ================= */}
        {activeTab === 'contact_security' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7 cols: Owner Contact & Social Links */}
            <div className="space-y-6 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6 lg:col-span-7">
              <h2 className="font-display text-lg font-semibold text-ice">
                网站所有者个人联系信息与社交媒体链接
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <FieldInput
                  label="个人称呼 / 站长署名"
                  value={draft.contact.ownerName}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, ownerName: v } })
                  }
                />
                <FieldInput
                  label="头衔角色"
                  value={draft.contact.ownerRole}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, ownerRole: v } })
                  }
                />
                <FieldInput
                  label="直连个人邮箱"
                  value={draft.contact.primaryEmail}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, primaryEmail: v } })
                  }
                />
                <FieldInput
                  label="PGP 公钥指纹"
                  value={draft.contact.pgpFingerprint}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, pgpFingerprint: v } })
                  }
                />
                <FieldInput
                  label="所在地与时区说明"
                  value={draft.contact.locationLabel}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, locationLabel: v } })
                  }
                />
                <FieldInput
                  label="监听在线窗口"
                  value={draft.contact.operatingHours}
                  onChange={(v) =>
                    setDraft({ ...draft, contact: { ...draft.contact, operatingHours: v } })
                  }
                />
              </div>

              <FieldTextarea
                label="合作页个人简介"
                rows={3}
                value={draft.contact.bio}
                onChange={(v) => setDraft({ ...draft, contact: { ...draft.contact, bio: v } })}
              />

              <div className="border-t border-klein-vivid/20 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs text-klein-ice">
                    社交媒体跳转矩阵 ({draft.socialChannels.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        socialChannels: [
                          ...draft.socialChannels,
                          {
                            id: `social-${Date.now()}`,
                            platform: 'website',
                            label: '个人主页',
                            handle: '@owner',
                            href: 'https://example.com',
                            protocol: 'HTTPS // WEB',
                          },
                        ],
                      })
                    }
                    className="rounded-full bg-klein px-3 py-1 text-xs text-white"
                  >
                    + 添加社交平台
                  </button>
                </div>

                <div className="space-y-3">
                  {draft.socialChannels.map((ch, cIdx) => (
                    <div
                      key={ch.id}
                      className="grid grid-cols-1 gap-2.5 rounded-xl border border-klein-vivid/20 bg-[#040B1E] p-3.5 sm:grid-cols-12"
                    >
                      <select
                        aria-label="社交平台"
                        value={ch.platform}
                        onChange={(e) => {
                          const next = [...draft.socialChannels]
                          next[cIdx] = { ...ch, platform: e.target.value as SocialPlatformId }
                          setDraft({ ...draft, socialChannels: next })
                        }}
                        className="h-9 min-w-0 rounded-lg border border-klein-vivid/30 bg-[#020614] px-2 text-xs text-ice sm:col-span-4"
                      >
                        {SOCIAL_PLATFORMS.map((p) => (
                          <option key={p} value={p}>
                            {p.toUpperCase()}
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label="展示名称"
                        value={ch.label}
                        onChange={(e) => {
                          const next = [...draft.socialChannels]
                          next[cIdx] = { ...ch, label: e.target.value }
                          setDraft({ ...draft, socialChannels: next })
                        }}
                        placeholder="展示名称"
                        className="h-9 min-w-0 rounded-lg border border-klein-vivid/30 bg-[#020614] px-2.5 text-xs text-ice sm:col-span-4"
                      />
                      <input
                        aria-label="社交账号"
                        value={ch.handle}
                        onChange={(e) => {
                          const next = [...draft.socialChannels]
                          next[cIdx] = { ...ch, handle: e.target.value }
                          setDraft({ ...draft, socialChannels: next })
                        }}
                        placeholder="社交账号（@用户名）"
                        className="h-9 min-w-0 rounded-lg border border-klein-vivid/30 bg-[#020614] px-2.5 text-xs text-ice sm:col-span-4"
                      />
                      <input
                        aria-label="社交平台链接"
                        value={ch.href}
                        onChange={(e) => {
                          const next = [...draft.socialChannels]
                          next[cIdx] = { ...ch, href: e.target.value }
                          setDraft({ ...draft, socialChannels: next })
                        }}
                        placeholder="https://..."
                        className="h-9 min-w-0 rounded-lg border border-klein-vivid/30 bg-[#020614] px-2.5 font-mono text-xs text-ice sm:col-span-10"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            socialChannels: draft.socialChannels.filter((_, i) => i !== cIdx),
                          })
                        }
                        className="text-xs text-ember hover:underline sm:col-span-2"
                      >
                        删除
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 cols: Key Rotation, Backup & Security Audit Log */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={(e) => void handleRotatePassphrase(e)}
                className="space-y-4 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6"
              >
                <h3 className="font-display text-base font-semibold text-ice">
                  轮换管理员主口令（PBKDF2-SHA512）
                </h3>
                <FieldInput
                  label="当前主口令"
                  type="password"
                  value={currentKeyInput}
                  onChange={setCurrentKeyInput}
                />
                <FieldInput
                  label="新主口令（至少 10 个字符，最多 256 个 UTF-8 字节）"
                  type="password"
                  value={newKeyInput}
                  onChange={setNewKeyInput}
                />
                <button
                  type="submit"
                  className="pressable w-full rounded-full bg-klein py-2.5 text-xs font-semibold text-white shadow-klein-glow hover:bg-klein-mid"
                >
                  立即重哈希并轮换主口令
                </button>
              </form>

              <div className="space-y-3 rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6">
                <h3 className="font-display text-base font-semibold text-ice">
                  数据归档导出与恢复
                </h3>
                <div className="grid gap-2.5">
                  <button
                    type="button"
                    onClick={handleExportTypeScript}
                    className="pressable rounded-xl border border-klein-vivid/35 bg-[#040B1E] px-4 py-2.5 text-left font-mono text-xs text-klein-ice hover:border-klein-ice hover:text-white"
                  >
                    ↓ 导出脱敏后的 siteDefaultData.ts 源码文件
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="pressable rounded-xl border border-klein-vivid/35 bg-[#040B1E] px-4 py-2.5 text-left font-mono text-xs text-ice-dim hover:border-klein-ice hover:text-white"
                  >
                    ↓ 导出完整 JSON 数据备份
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFactoryReset()}
                    className="pressable rounded-xl border border-ember/40 bg-ember/10 px-4 py-2.5 text-left font-mono text-xs text-ember hover:bg-ember/20"
                  >
                    ↺ 恢复出厂默认占位数据
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-klein-vivid/25 bg-[#06112B]/90 p-6">
                <h3 className="font-mono text-xs tracking-[0.2em] text-klein-ice">
                  SECURITY AUDIT LOG // 最近安全审计事件
                </h3>
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto font-mono text-[11px]">
                  {auditLogs.length === 0 ? (
                    <p className="text-ice-muted">暂无审计记录</p>
                  ) : (
                    auditLogs.map((log, idx) => (
                      <div
                        key={`${log.ts}-${idx}`}
                        className="rounded-lg border border-klein-vivid/15 bg-[#030819] px-3 py-2"
                      >
                        <div className="flex justify-between text-klein-ice">
                          <span>{log.event}</span>
                          <span className="text-ice-muted">{log.ts.slice(11, 19)}</span>
                        </div>
                        <div className="mt-0.5 truncate text-ice-muted">
                          [{log.ip}] {log.detail}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function FieldInput({
  label,
  value,
  onChange,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (next: string) => void
  type?: 'text' | 'password'
}) {
  return (
    <div>
      <label className="block font-mono text-[11px] text-ice-muted">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-10 w-full rounded-xl border border-klein-vivid/30 bg-[#030819] px-3.5 text-xs text-ice focus:border-klein-ice focus:outline-none"
      />
    </div>
  )
}

function FieldTextarea({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string
  value: string | string[]
  onChange: (next: string) => void
  rows?: number
}) {
  return (
    <div>
      <label className="block font-mono text-[11px] text-ice-muted">{label}</label>
      <textarea
        rows={rows}
        value={Array.isArray(value) ? value.join('\n') : value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          if (Array.isArray(value)) {
            const cleaned = value.map((line) => line.trim()).filter(Boolean).join('\n')
            if (cleaned !== value.join('\n')) onChange(cleaned)
          }
        }}
        className="mt-1.5 w-full rounded-xl border border-klein-vivid/30 bg-[#030819] p-3.5 text-xs leading-relaxed text-ice focus:border-klein-ice focus:outline-none"
      />
    </div>
  )
}
