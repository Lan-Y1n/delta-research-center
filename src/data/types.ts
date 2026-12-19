export type InstituteIconKey = 'atom' | 'dna' | 'flask' | 'sigma' | 'compass' | 'shield'

export interface Institute {
  id: string
  slug: string
  code: string
  order: number
  name: string
  nameEn: string
  kind: 'institute' | 'division'
  icon: InstituteIconKey
  image: string
  tagline: string
  description: string
  directives: string[]
  facilities: string[]
  coordinates: string
}

export interface Leader {
  id: string
  slug: string
  personnelCode: string
  order: number
  name: string
  nameEn: string
  title: string
  instituteId: string
  instituteSlug: string
  portrait: string
  clearanceLevel: 'OMEGA' | 'ALPHA' | 'REDACTED'
  isEncrypted: boolean
  summary: string
  dossier: string
  academicBackground: string[]
  researchFocus: string[]
  achievements: string[]
  securityNotes: string[]
  /** Server-only confidential memo; stripped from unauthenticated /api/content */
  privateAdminNote?: string
}

export type ProjectStatus = '研发中' | '绝密' | '验证中' | '已归档' | '待立项'

export interface Project {
  id: string
  name: string
  nameEn: string
  instituteId: string
  instituteSlug: string
  leadSlug: string
  progress: number
  status: ProjectStatus
  featured: boolean
  isPlaceholder: boolean
  coverLabel: string
  abstract: string
  telemetryLog: string[]
}

export interface ShowcaseStep {
  stepNumber: string
  title: string
  summary: string
  metricLabel: string
  metricValue: string
  statusBadge: string
  details: string[]
}

export interface ShowcasePlaceholder {
  id: string
  slotCode: string
  badge: string
  title: string
  titleEn: string
  instituteSlug: string
  visualPlaceholderLabel: string
  visualHint: string
  summary: string
  sourceNode: string
  chamberNode: string
  vaultNode: string
  steps: [ShowcaseStep, ShowcaseStep, ShowcaseStep, ShowcaseStep]
}

export interface AxiomPillar {
  code: string
  tag: string
  title: string
  subtitle: string
  body: string
  image: string
}

export interface CenterFigure {
  value: number
  decimals?: number
  suffix: string
  label: string
}

export interface FaqItem {
  question: string
  answer: string
}

export type SocialPlatformId = 'github' | 'x' | 'bilibili' | 'linkedin' | 'weibo' | 'scholar' | 'website'

export interface SocialChannel {
  id: string
  platform: SocialPlatformId
  label: string
  handle: string
  href: string
  protocol: string
}

export interface OwnerContact {
  ownerName: string
  ownerRole: string
  designation: string
  bio: string
  primaryEmail: string
  pgpFingerprint: string
  locationLabel: string
  operatingHours: string
  cooperationModes: { zh: string; en: string; desc: string }[]
}

export interface SiteMeta {
  brandZh: string
  brandEn: string
  heroBadge: string
  heroSplitTitle: string // Pipe-separated lines for data-split animation, e.g. "德尔塔|未来科研院所"
  heroSubtitleEn: string
  heroLead: string
  ribbonItems: string[]
  manifestoScrub: string // Space-separated phrases for scroll-scrubbed illumination
  centerIntroTitle: string
  centerIntroLead: string
}

export interface SiteContentData {
  meta: SiteMeta
  institutes: Institute[]
  personnel: Leader[]
  projects: Project[]
  showcasePlaceholders: ShowcasePlaceholder[]
  axioms: AxiomPillar[]
  figures: CenterFigure[]
  faqs: FaqItem[]
  contact: OwnerContact
  socialChannels: SocialChannel[]
  updatedAt: string
}
