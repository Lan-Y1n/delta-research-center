export interface ProjectSeed {
  projectCode: string
  name: string
  nameEn: string
  instituteSlug: string
  leadPersonnelSlug?: string
  progress: number
  status: '绝密' | '研发中' | '封存' | '已归档'
  featured: boolean
  abstract: string
}

/**
 * Seed data for Delta Research Center's research archive.
 * Strictly used to populate PostgreSQL on initial boot; manage live records via /delta-command.
 */
export const projectsSeed: ProjectSeed[] = [
  {
    projectCode: 'DLT-PRJ-001',
    name: '极低温拓扑量子相干阵列',
    nameEn: 'SUB-MK TOPOLOGICAL QUANTUM COHERENCE ARRAY',
    instituteSlug: 'physics',
    leadPersonnelSlug: 'lan-yin',
    progress: 68,
    status: '研发中',
    featured: true,
    abstract:
      '构建亚毫开尔文温区下的马约拉纳零能模编织实验平台，验证抗退相干非阿贝尔统计操控管线。关键退相干抑制参数与基底晶格配比当前标记为 [DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-002',
    name: '真空零点场微扰干涉仪',
    nameEn: 'VACUUM ZERO-POINT METRIC INTERFEROMETER',
    instituteSlug: 'physics',
    leadPersonnelSlug: 'lan-yin',
    progress: 41,
    status: '绝密',
    featured: true,
    abstract:
      '利用超稳腔激光锁相回路探测微观尺度卡西米尔边界条件突变的非线性耦合效应。二期高功率激光注入实验遥测数据：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-003',
    name: '正交合成基因回路稳态编译器',
    nameEn: 'ORTHOGONAL GENE-CIRCUIT HOMEOSTASIS COMPILER',
    instituteSlug: 'biology',
    leadPersonnelSlug: 'hui-shi',
    progress: 84,
    status: '研发中',
    featured: true,
    abstract:
      '面向多细胞合成体系建立可形式化验证的转录调控逻辑门标准件库，抑制长周期传代中的表观遗传漂移。核心菌株序列签名：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-004',
    name: '超分子自修复笼状催化晶格',
    nameEn: 'SUPRAMOLECULAR SELF-HEALING CATALYTIC LATTICE',
    instituteSlug: 'chemistry',
    leadPersonnelSlug: 'classified-chemistry',
    progress: 53,
    status: '研发中',
    featured: true,
    abstract:
      '通过可逆配位键动力学重构高通量多孔晶体材料，在强辐射与极端温压环境下维持单原子活性中心稳定转化率。合成路径附录：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-005',
    name: '高维非交换流形后量子归约框架',
    nameEn: 'NONCOMMUTATIVE MANIFOLD POST-QUANTUM REDUCTION',
    instituteSlug: 'mathematics',
    leadPersonnelSlug: 'classified-mathematics',
    progress: 29,
    status: '绝密',
    featured: true,
    abstract:
      '针对中心内部跨域通信链路设计基于高维流形同伦复杂度的零知识认证原语，已完成核心引理的机器形式化核验。证明核心分支：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-006',
    name: '高阶自主智能价值对齐公理白皮书',
    nameEn: 'AXIOMATIC ALIGNMENT PROTOCOL FOR AUTONOMOUS AGENTS',
    instituteSlug: 'philosophy',
    leadPersonnelSlug: 'zhi-yan',
    progress: 92,
    status: '研发中',
    featured: true,
    abstract:
      '建立跨学科科研自动化体与人类终审伦理委员会之间的形式化否决权边界，确立不可绕过的认识论透明度准则。内部否决案例卷宗：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-007',
    name: '深层扇区全频段电磁静默护盾',
    nameEn: 'DEEP-SECTOR FULL-SPECTRUM EM CONTAINMENT AEGIS',
    instituteSlug: 'armed-forces',
    leadPersonnelSlug: 'classified-armed-forces',
    progress: 100,
    status: '封存',
    featured: false,
    abstract:
      '覆盖地下核心实验扇区的主动自适应电磁屏蔽与声学隔离阵列，已完成全负荷实战演练并转入战备封存值守状态。布防拓扑图：[DATA ENCRYPTED / 权限不足]。',
  },
  {
    projectCode: 'DLT-PRJ-008',
    name: '亚细胞器超分辨时空动态图谱',
    nameEn: 'SUB-ORGANELLE SPATIOTEMPORAL IMAGING ATLAS',
    instituteSlug: 'biology',
    leadPersonnelSlug: 'hui-shi',
    progress: 100,
    status: '已归档',
    featured: false,
    abstract:
      '完成活体细胞器纳米级互作网络的标准化光学采集与自动分割标注管线，基础数据集已归档至中心冷存储样本库。涉密元数据区：[DATA ENCRYPTED / 权限不足]。',
  },
]
