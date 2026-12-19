export interface PersonnelSeed {
  slug: string
  personnelCode: string
  order: number
  name: string
  nameEn: string
  title: string
  clearanceLevel: 'OMEGA' | 'ALPHA' | 'REDACTED'
  isEncrypted: boolean
  instituteSlug: string
  dossier: string
  researchFocus: { topic: string }[]
}

/**
 * Seed data for the 6 Institute Leaders.
 * Carries over Lan Yin (澜因), Hui Shi (慧矢), and Zhi Yan (质湮),
 * with sci-fi encrypted placeholders for the remaining 3 institutes.
 */
export const personnelSeed: PersonnelSeed[] = [
  {
    slug: 'lan-yin',
    personnelCode: 'DLT-DIR-01',
    order: 1,
    name: '澜因',
    nameEn: 'LAN YIN',
    title: '物理研究院院长 · Director of Physics',
    clearanceLevel: 'OMEGA',
    isEncrypted: false,
    instituteSlug: 'physics',
    dossier:
      '档案摘要 // CLEARANCE Ω：统筹物理研究院全部理论模型与极低温量子实验平台建设。早期学术履历与深空探测合作记录处于分段脱敏状态：[DATA ENCRYPTED / 权限不足] — 仅限德尔塔最高学术委员会终端调阅完整原始卷宗。',
    researchFocus: [
      { topic: '极端条件凝聚态量子相变 · Quantum Phase Transitions' },
      { topic: '时空微扰精密干涉测量学 · Spacetime Metric Interferometry' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
  {
    slug: 'hui-shi',
    personnelCode: 'DLT-DIR-02',
    order: 2,
    name: '慧矢',
    nameEn: 'HUI SHI',
    title: '生物研究院院长 · Director of Biology',
    clearanceLevel: 'OMEGA',
    isEncrypted: false,
    instituteSlug: 'biology',
    dossier:
      '档案摘要 // CLEARANCE Ω：主导生物研究院正交基因回路编译与亚细胞动态成像规范制定。涉及跨物种信息编码实验的阶段性日志已被系统自动遮蔽：[DATA ENCRYPTED / 权限不足]。',
    researchFocus: [
      { topic: '可编程合成生物系统稳态控制 · Programmable Synthetic Biology' },
      { topic: '多尺度神经生物信息拓扑 · Neural Bio-Information Topology' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
  {
    slug: 'classified-chemistry',
    personnelCode: 'DLT-DIR-03',
    order: 3,
    name: '[DATA ENCRYPTED / 权限不足]',
    nameEn: 'CODENAME // ALCHEMIST-03',
    title: '化学研究院院长 · Director of Chemistry',
    clearanceLevel: 'REDACTED',
    isEncrypted: true,
    instituteSlug: 'chemistry',
    dossier:
      '[DATA ENCRYPTED / 权限不足] // SECURITY PROTOCOL DLT-SEC-403：该负责人身份特征、声纹哈希及过往履历已被列为绝密级封存条目。任何未携带 Ω 级硬件密钥的检索请求均已被安全审计日志记录。',
    researchFocus: [
      { topic: '原子级精准催化构型设计 · Atomic-Precision Catalysis' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
  {
    slug: 'classified-mathematics',
    personnelCode: 'DLT-DIR-04',
    order: 4,
    name: '[DATA ENCRYPTED / 权限不足]',
    nameEn: 'CODENAME // ALEPH-04',
    title: '数学研究院院长 · Director of Mathematics',
    clearanceLevel: 'REDACTED',
    isEncrypted: true,
    instituteSlug: 'mathematics',
    dossier:
      '[DATA ENCRYPTED / 权限不足] // SECURITY PROTOCOL DLT-SEC-404：数学研究院首席负责人实行零公开露面制度，所有公理化审查签名均通过零知识证明协议自动签发，不保留明文个人档案。',
    researchFocus: [
      { topic: '高维流形拓扑与形式化证明系统 · Manifold Topology & Formal Proofs' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
  {
    slug: 'zhi-yan',
    personnelCode: 'DLT-DIR-05',
    order: 5,
    name: '质湮',
    nameEn: 'ZHI YAN',
    title: '哲学研究院院长 · Director of Philosophy',
    clearanceLevel: 'OMEGA',
    isEncrypted: false,
    instituteSlug: 'philosophy',
    dossier:
      '档案摘要 // CLEARANCE Ω：执掌哲学研究院方法论与前沿伦理终审委员会，负责制定跨学科概念边界与高风险科研项目的价值对齐否决权条款。部分闭门伦理裁决纪要：[DATA ENCRYPTED / 权限不足]。',
    researchFocus: [
      { topic: '科学认识论与物理学哲学基础 · Epistemology & Foundations of Science' },
      { topic: '心智计算理论与形式伦理架构 · Mind, Computation & Formal Ethics' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
  {
    slug: 'classified-armed-forces',
    personnelCode: 'DLT-DIR-06',
    order: 6,
    name: '[DATA ENCRYPTED / 权限不足]',
    nameEn: 'COMMANDER // AEGIS-06',
    title: '武装力量最高统帅 · Supreme Commander',
    clearanceLevel: 'REDACTED',
    isEncrypted: true,
    instituteSlug: 'armed-forces',
    dossier:
      '[DATA ENCRYPTED / 权限不足] // MILITARY BLACKOUT DLT-MIL-000：武装力量最高指挥链受独立战备宪章管辖，指挥官身份、生物识别特征与实时驻地坐标永久处于最高密级静默状态。',
    researchFocus: [
      { topic: '战略设施全域防卫与态势感知 · Full-Spectrum Strategic Defense' },
      { topic: '[DATA ENCRYPTED / 权限不足]' },
    ],
  },
]
