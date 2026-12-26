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

export type ResearchArchiveStatus = '公开' | '内部' | '草稿' | '已归档'

/**
 * 科研档案 / 知识库条目：面向站点与后台检索设计的结构化实体
 */
export interface ResearchArchive {
  /** 唯一标识，例如 "DLT-ARC-001" */
  id: string
  /** URL 友好且唯一的检索别名 */
  slug: string
  /** 业务档案编号，便于按编号精确检索 */
  code: string
  /** 中文标题（主检索字段） */
  title: string
  /** 摘要与核心内容说明（全文检索字段） */
  summary: string
  /** 主题标签列表，用于多标签筛选与聚合检索 */
  tags: string[]
  /** 英文标题（双语检索字段） */
  titleEn?: string
  /** 档案分类标识，例如「实验报告」「理论文献」「操作规程」 */
  category?: string
  /** 档案发布与可见状态，用于状态筛选 */
  status?: ResearchArchiveStatus
  /** 关联所属院所 slug（对应 Institute.slug） */
  instituteSlug?: string
  /** 关联负责人 slug（对应 Leader.slug） */
  leadSlug?: string
  /** 发布或归档时间（ISO-8601 字符串），便于按时间范围筛选或排序 */
  publishedAt?: string
  /** 补充检索关键词 / 同义词列表 */
  keywords?: string[]
}

/** ResearchArchive 中支持文本搜索或条件筛选的字段键集合 */
export type ResearchArchiveSearchField = keyof Pick<
  ResearchArchive,
  | 'id'
  | 'slug'
  | 'code'
  | 'title'
  | 'titleEn'
  | 'summary'
  | 'tags'
  | 'keywords'
  | 'category'
  | 'status'
  | 'instituteSlug'
  | 'leadSlug'
>

/** 科研档案搜索与多条件筛选参数结构 */
export interface ResearchArchiveSearchQuery {
  /** 关键词全文检索输入 */
  query?: string
  /** 按标签筛选 */
  tags?: string[]
  /** 按关键词筛选 */
  keywords?: string[]
  /** 按分类筛选 */
  category?: string
  /** 按状态筛选 */
  status?: ResearchArchiveStatus
  /** 按所属院所筛选（对应 Institute.slug） */
  instituteSlug?: string
  /** 按负责人筛选（对应 Leader.slug） */
  leadSlug?: string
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
