import type { SiteContentData } from '../src/data/types.ts'

type Check = (value: unknown, path: string) => void

function invalid(path: string, reason: string): never {
  throw new Error(`网站内容校验失败，${path} ${reason}`)
}

function object(fields: Record<string, Check>): Check {
  return (value, path) => {
    if (!value || typeof value !== 'object' || Object.getPrototypeOf(value) !== Object.prototype) {
      invalid(path, '必须是对象')
    }
    for (const [key, validate] of Object.entries(fields)) {
      validate((value as Record<string, unknown>)[key], `${path}.${key}`)
    }
  }
}

function list(item: Check, required = false): Check {
  return (value, path) => {
    if (!Array.isArray(value)) invalid(path, '必须是数组')
    if (required && !value.length) invalid(path, '至少需要一条记录')
    value.forEach((entry, index) => item(entry, `${path}[${index}]`))
  }
}

const text: Check = (value, path) => {
  if (typeof value !== 'string') invalid(path, '必须是文本')
}
const strings = list(text)
const bool: Check = (value, path) => {
  if (typeof value !== 'boolean') invalid(path, '必须是布尔值')
}
const number: Check = (value, path) => {
  if (!Number.isFinite(value)) invalid(path, '必须是有效数字')
}
const slug: Check = (value, path) => {
  if (typeof value !== 'string' || !value.trim() || value !== value.trim() || /[\\/?#%]|^\.\.?$/.test(value)) {
    invalid(path, '必须是有效的路径标识')
  }
}

const step = object({
  stepNumber: text, title: text, summary: text, metricLabel: text, metricValue: text,
  statusBadge: text, details: strings,
})

// updatedAt is assigned by the server. Validate all data the portal and editor consume.
const fields: Record<Exclude<keyof SiteContentData, 'updatedAt'>, Check> = {
  meta: object({
    brandZh: text, brandEn: text, heroBadge: text, heroSplitTitle: text, heroSubtitleEn: text,
    heroLead: text, ribbonItems: strings, manifestoScrub: text, centerIntroTitle: text, centerIntroLead: text,
  }),
  contact: object({
    ownerName: text, ownerRole: text, designation: text, bio: text, primaryEmail: text,
    pgpFingerprint: text, locationLabel: text, operatingHours: text,
    cooperationModes: list(object({ zh: text, en: text, desc: text })),
  }),
  institutes: list(object({
    id: text, slug, code: text, order: number, name: text, nameEn: text, kind: text, icon: text,
    image: text, tagline: text, description: text, directives: strings, facilities: strings, coordinates: text,
  }), true),
  personnel: list(object({
    id: text, slug, personnelCode: text, order: number, name: text, nameEn: text, title: text,
    instituteId: text, instituteSlug: slug, portrait: text, clearanceLevel: text, isEncrypted: bool,
    summary: text, dossier: text, academicBackground: strings, researchFocus: strings,
    achievements: strings, securityNotes: strings,
    privateAdminNote: (value, path) => { if (value !== undefined) text(value, path) },
  }), true),
  projects: list(object({
    id: (value, path) => slug(value, `项目编号 ${path}`),
    name: text, nameEn: text, instituteId: text, instituteSlug: slug, leadSlug: slug, progress: number,
    status: text, featured: bool, isPlaceholder: bool, coverLabel: text, abstract: text, telemetryLog: strings,
  })),
  showcasePlaceholders: list(object({
    id: text, slotCode: text, badge: text, title: text, titleEn: text, instituteSlug: slug,
    visualPlaceholderLabel: text, visualHint: text, summary: text, sourceNode: text, chamberNode: text, vaultNode: text,
    steps(value, path) {
      if (!Array.isArray(value) || value.length !== 4) invalid(path, '必须包含四个阶段')
      list(step)(value, path)
    },
  })),
  axioms: list(object({ code: text, tag: text, title: text, subtitle: text, body: text, image: text })),
  figures: list(object({
    value: number, suffix: text, label: text,
    decimals(value, path) {
      if (value !== undefined && !(typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100)) {
        invalid(path, '必须是 0 到 100 的整数')
      }
    },
  })),
  faqs: list(object({ question: text, answer: text })),
  socialChannels: list(object({ id: text, platform: text, label: text, handle: text, href: text, protocol: text })),
}

const validate = object(fields)
export function validateSiteContent(value: unknown) {
  validate(value, 'content')
  const site = value as SiteContentData
  for (const [name, ids] of [
    ['项目编号', site.projects.map(item => item.id)],
    ['院所标识', site.institutes.map(item => item.slug)],
    ['负责人标识', site.personnel.map(item => item.slug)],
  ] as const) {
    if (new Set(ids).size !== ids.length) throw new Error(`${name}重复，请修改后再保存`)
  }
}
