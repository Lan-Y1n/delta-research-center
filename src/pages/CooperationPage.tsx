import { useState } from 'react'
import { useSiteData } from '@/context/SiteDataContext'
import { RevealBlock, SplitHeading } from '@/components/FrontierPrimitives'
import { ArrowUpRightIcon, SocialGlyph } from '@/components/Icons'
import { VisitorMessages } from '@/components/messages/VisitorMessages'

export function CooperationPage() {
  const { data } = useSiteData()
  const { contact, socialChannels } = data
  const [copiedField, setCopiedField] = useState<'email' | 'pgp' | null>(null)

  const copyText = async (value: string, field: 'email' | 'pgp') => {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedField(field)
      window.setTimeout(() => setCopiedField(null), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div className="min-h-screen pb-24">
      <section className="tl-page-hero">
        <svg
          className="cta-lanes pointer-events-none absolute inset-0 h-full w-full opacity-45"
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <path d="M520 50C760 50 860 210 1220 210" />
          <path d="M520 130C760 130 860 210 1220 210" />
          <path className="is-klein" d="M520 210 L1220 210" />
          <path d="M520 290C760 290 860 210 1220 210" />
          <path d="M520 370C760 370 860 210 1220 210" />
        </svg>

        <div className="tl-wrap relative z-10">
          <div className="tl-eyebrow">
            <span className="live-dot" />
            <span>{contact.designation}</span>
          </div>

          <SplitHeading
            as="h1"
            immediate
            text="合作与个人联系"
            className="tl-h1 mt-4 text-white"
          />

          <p className="tl-serif-sub mt-2">External Liaison &amp; Social Channels</p>

          <p className="tl-lede mt-5">{contact.bio}</p>
          <a href="#messages" className="mt-5 inline-block text-sm text-klein-glow hover:text-white lg:hidden">
            给站长留言 ↓
          </a>
        </div>
      </section>

      <div className="tl-wrap pt-16 sm:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Sticky Focal Contact Card */}
          <aside className="lg:sticky lg:top-[calc(var(--nav-h)+36px)] lg:col-span-5">
            <div className="rounded-3xl bg-[#0D111C] p-7 ring-1 ring-white/[0.07] sm:p-8">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                SITE OWNER · 网站所有者
              </div>
              <h2 className="mt-2 font-serif text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {contact.ownerName}
              </h2>
              <p className="mt-1 text-sm text-white/50">{contact.ownerRole}</p>

              {/* Dominant Primary Email Anchor */}
              <div className="mt-7 rounded-2xl bg-[#06080E] p-5 ring-1 ring-[#3B6EFF]/25">
                <div className="font-mono text-[10px] tracking-[0.16em] text-[#85A9FF]/70">
                  DIRECT ELECTRONIC MAIL
                </div>
                <a
                  href={`mailto:${contact.primaryEmail}`}
                  className="mt-2 block break-all font-display text-xl font-semibold tracking-tight text-white hover:text-[#85A9FF] sm:text-2xl"
                >
                  {contact.primaryEmail}
                </a>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <a
                    href={`mailto:${contact.primaryEmail}`}
                    className="tl-btn tl-btn--sm tl-btn--primary"
                  >
                    <span>发送邮件</span>
                    <ArrowUpRightIcon className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => copyText(contact.primaryEmail, 'email')}
                    className="tl-btn tl-btn--sm tl-btn--ghost"
                  >
                    {copiedField === 'email' ? '✓ 已复制' : '复制邮箱'}
                  </button>
                </div>
              </div>

              {/* Receded PGP & Timezone Metadata */}
              <div className="mt-5 rounded-2xl bg-[#06080E]/55 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-[0.16em] text-white/30">
                    PGP FINGERPRINT
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(contact.pgpFingerprint, 'pgp')}
                    className="font-mono text-[10.5px] text-[#85A9FF]/75 hover:text-white"
                  >
                    {copiedField === 'pgp' ? '✓ 已复制' : '复制'}
                  </button>
                </div>
                <div className="mt-1.5 break-words font-mono text-[11px] leading-relaxed text-white/50">
                  {contact.pgpFingerprint}
                </div>
              </div>

              <div className="mt-5 space-y-2.5 border-t border-white/[0.05] pt-4 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="font-mono text-[10.5px] text-white/30">坐标时区</span>
                  <span className="text-right text-white/55">{contact.locationLabel}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="font-mono text-[10.5px] text-white/30">联络窗口</span>
                  <span className="text-right text-white/55">{contact.operatingHours}</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Right Column: Clickable Social Media Matrix + Cooperation Modes */}
          <div className="min-w-0 space-y-14 lg:col-span-7">
            <VisitorMessages />
            <section aria-labelledby="social-links-heading">
              <div className="mb-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                  SOCIAL PLATFORMS · 点击图标跳转对应平台
                </div>
                <h2
                  id="social-links-heading"
                  className="mt-2 font-serif text-2xl font-bold text-white sm:text-3xl"
                >
                  社交媒体与学术主页
                </h2>
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2">
                {socialChannels.map((channel, idx) => (
                  <RevealBlock key={channel.id} index={idx % 2}>
                    <a
                      href={channel.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`跳转至 ${channel.label} (${channel.handle})`}
                      className="pressable group flex items-center justify-between rounded-2xl bg-[#0D111C] p-5 ring-1 ring-white/[0.05] transition-all hover:bg-[#141A2B] hover:ring-[#3B6EFF]/45"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#002FA7] text-white shadow-klein-glow transition-transform duration-200 group-hover:scale-105">
                          <SocialGlyph platform={channel.platform} className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-display text-base font-semibold text-white">
                            {channel.label.split('·')[0].trim()}
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-white/40 [overflow-wrap:anywhere] group-hover:text-[#85A9FF]">
                            {channel.handle}
                          </div>
                        </div>
                      </div>

                      <ArrowUpRightIcon className="ml-3 h-4 w-4 shrink-0 text-white/30 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                    </a>
                  </RevealBlock>
                ))}
              </div>
            </section>

            {/* Receded Supporting Cooperation Modes */}
            <section aria-label="合作方向">
              <div className="mb-6">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/30">
                  COLLABORATION · 合作范畴
                </div>
                <h2 className="mt-2 font-serif text-2xl font-bold text-white">开放协作方向</h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {contact.cooperationModes.map((mode, idx) => (
                  <RevealBlock key={mode.zh} index={idx}>
                    <div className="h-full rounded-2xl bg-[#0D111C]/75 p-6">
                      <div className="font-expanded text-xs font-bold text-[#85A9FF]/75">
                        0{idx + 1}
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-bold text-white">{mode.zh}</h3>
                      <p className="mt-0.5 font-serif text-xs italic text-white/35">{mode.en}</p>
                      <p className="mt-2.5 text-xs leading-relaxed text-white/50">{mode.desc}</p>
                    </div>
                  </RevealBlock>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
