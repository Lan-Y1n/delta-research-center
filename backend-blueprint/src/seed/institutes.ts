export interface InstituteSeed {
  slug: string
  code: string
  order: number
  name: string
  nameEn: string
  icon: 'atom' | 'dna' | 'flask-conical' | 'sigma' | 'compass' | 'shield-alert'
  description: string
  researchDirectives: { directive: string }[]
  facilities: { facility: string }[]
}

/**
 * Seed data for the 6 core institutes of Delta Research Center.
 * Strictly used to bootstrap PostgreSQL on first run; manage live records via /delta-command.
 */
export const institutesSeed: InstituteSeed[] = [
  {
    slug: 'physics',
    code: 'DLT-INST-01',
    order: 1,
    name: '物理研究院',
    nameEn: 'INSTITUTE OF PHYSICS',
    icon: 'atom',
    description:
      '面向高能场论、极端凝聚态与时空度规微扰展开基础与前瞻性实验研究。核心数据链路处于量子态实时校验保护之下，部分高能束流参数当前标记为 [DATA ENCRYPTED / 权限不足]。',
    researchDirectives: [
      { directive: '零点真空涨落精密干涉测量 · Vacuum Fluctuation Interferometry' },
      { directive: '拓扑超导相变与低温量子输运 · Topological Superconductivity' },
      { directive: '受控高能粒子径迹重构协议 · High-Energy Track Reconstruction' },
      { directive: '[DATA ENCRYPTED / 权限不足] · CLASSIFIED DIRECTIVE PHY-04' },
    ],
    facilities: [
      { facility: '极低温亚毫开尔文实验阵列 · Sub-mK Cryogenic Array' },
      { facility: '环形同步辐射精密测量站 · Synchrotron Metrology Ring' },
      { facility: '[DATA ENCRYPTED / 权限不足] · SECTOR B-07 DEEP VAULT' },
    ],
  },
  {
    slug: 'biology',
    code: 'DLT-INST-02',
    order: 2,
    name: '生物研究院',
    nameEn: 'INSTITUTE OF BIOLOGY',
    icon: 'dna',
    description:
      '聚焦分子可编程生命系统、合成基因回路稳态控制及跨尺度神经信息编码。涉密生物样本特征图谱受三级生物数字隔离墙约束，未授权终端访问将返回 [DATA ENCRYPTED / 权限不足]。',
    researchDirectives: [
      { directive: '正交合成基因组编译与纠错 · Orthogonal Synthetic Genomics' },
      { directive: '亚细胞器超分辨动态动力学图谱 · Organelle Spatiotemporal Atlas' },
      { directive: '神经突触光电混合信号解码 · Neuro-Photonic Signal Decoding' },
      { directive: '[DATA ENCRYPTED / 权限不足] · CLASSIFIED DIRECTIVE BIO-04' },
    ],
    facilities: [
      { facility: '冷冻电镜全自动重构中心 · Cryo-EM Reconstruction Core' },
      { facility: '闭环高通量微流控合成平台 · Closed-Loop Biofoundry' },
      { facility: '零外泄数字生物样本冷库 · Isolated Cryo-Biobank' },
    ],
  },
  {
    slug: 'chemistry',
    code: 'DLT-INST-03',
    order: 3,
    name: '化学研究院',
    nameEn: 'INSTITUTE OF CHEMISTRY',
    icon: 'flask-conical',
    description:
      '致力于原子级精准催化、超分子自组装晶格以及极端环境耐受特种高分子合成。配位键能动力学原始遥测流已脱敏处理：[DATA ENCRYPTED / 权限不足]。',
    researchDirectives: [
      { directive: '单原子活性位点定向构筑 · Single-Atom Catalytic Architecture' },
      { directive: '高维金属有机框架孔道编程 · Programmable MOF Lattices' },
      { directive: '飞秒激光瞬态化学键断裂追踪 · Femtosecond Bond Spectroscopy' },
      { directive: '[DATA ENCRYPTED / 权限不足] · CLASSIFIED DIRECTIVE CHM-04' },
    ],
    facilities: [
      { facility: '超快光谱原位表征矩阵 · Ultrafast In-Situ Spectroscopy Matrix' },
      { facility: '高压超临界合成反应舱 · Supercritical Synthesis Chamber' },
      { facility: '[DATA ENCRYPTED / 权限不足] · AUTOMATED REAGENT BUNKER' },
    ],
  },
  {
    slug: 'mathematics',
    code: 'DLT-INST-04',
    order: 4,
    name: '数学研究院',
    nameEn: 'INSTITUTE OF MATHEMATICS',
    icon: 'sigma',
    description:
      '构建跨院所公理化形式验证底座，深耕高维流形几何拓扑、非交换代数及后量子密码复杂度下界证明。核心形式化证明树当前状态：[DATA ENCRYPTED / 权限不足]。',
    researchDirectives: [
      { directive: '高维流形同伦与几何不变量分类 · High-Dimensional Manifold Topology' },
      { directive: '非线性偏微分方程奇点正则化 · Nonlinear PDE Singularity Analysis' },
      { directive: '抗量子格密码归约形式化验证 · Lattice Cryptography Formal Proof' },
      { directive: '[DATA ENCRYPTED / 权限不足] · CLASSIFIED DIRECTIVE MAT-04' },
    ],
    facilities: [
      { facility: '形式化定理自动推演集群 · Automated Theorem Proving Cluster' },
      { facility: '绝密算法手稿冷存储文献室 · Cold-Storage Axiom Archive' },
    ],
  },
  {
    slug: 'philosophy',
    code: 'DLT-INST-05',
    order: 5,
    name: '哲学研究院',
    nameEn: 'INSTITUTE OF PHILOSOPHY',
    icon: 'compass',
    description:
      '审视科学认识论边界、通用智能本体论地位以及高风险前沿技术的伦理裁决准则，为德尔塔研究中心全部绝密立项提供终审价值对齐与元理论审查框架。',
    researchDirectives: [
      { directive: '计算主义心智模型与意识判据 · Computational Philosophy of Mind' },
      { directive: '量子测量问题与实在论诠释 · Foundations & Ontology of Physics' },
      { directive: '高阶自主系统形式伦理约束协议 · Formal Ethics Alignment Protocol' },
      { directive: '[DATA ENCRYPTED / 权限不足] · CLASSIFIED DIRECTIVE PHI-04' },
    ],
    facilities: [
      { facility: '伦理审查终审推演沙盘室 · Ethics Deliberation Sandbox' },
      { facility: '概念史与逻辑元语言档案馆 · Conceptual Logic Archive' },
    ],
  },
  {
    slug: 'armed-forces',
    code: 'DLT-INST-06',
    order: 6,
    name: '武装力量',
    nameEn: 'ARMED FORCES DIVISION',
    icon: 'shield-alert',
    description:
      '直属德尔塔研究中心的独立战略防务与外勤特遣序列，负责深层科研设施物理防卫、高危异常样本押运及全球突发态势快速封控。编制与战术部署详情：[DATA ENCRYPTED / 权限不足]。',
    researchDirectives: [
      { directive: '深层科研扇区全天候物理与电磁屏蔽防卫 · Deep-Sector Perimeter Defense' },
      { directive: '高密级外勤科考与异常收容武装护卫 · Classified Field Escort' },
      { directive: '零时差应急态势感知与区域封控 · Zero-Latency Containment Response' },
    ],
    facilities: [
      { facility: '全频段电磁态势指挥中枢 · Tactical C4ISR Command Nexus' },
      { facility: '[DATA ENCRYPTED / 权限不足] · ORBITAL & SUBTERRANEAN GARRISON' },
    ],
  },
]
