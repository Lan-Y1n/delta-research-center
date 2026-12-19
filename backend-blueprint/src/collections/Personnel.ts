import type { CollectionConfig } from 'payload'

export const Personnel: CollectionConfig = {
  slug: 'personnel',
  labels: {
    singular: 'Personnel Dossier / 核心人员档案',
    plural: 'Personnel Dossiers / 核心人员库',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['personnelCode', 'name', 'title', 'institute', 'clearanceLevel', 'isEncrypted'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          label: 'Dossier ID / 档案路由标识 (for /leader/[id])',
        },
        {
          name: 'personnelCode',
          type: 'text',
          required: true,
          unique: true,
          label: 'Clearance Serial / 档案编号 (e.g. DLT-DIR-01)',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          index: true,
          label: 'Name (ZH) / 姓名或加密代号',
        },
        {
          name: 'nameEn',
          type: 'text',
          required: true,
          label: 'Codename / 英文名或代号',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          label: 'Role Title / 职务头衔',
        },
        {
          name: 'clearanceLevel',
          type: 'select',
          required: true,
          defaultValue: 'OMEGA',
          label: 'Security Clearance / 密级',
          options: [
            { label: 'LEVEL-Ω // OMEGA (最高权限)', value: 'OMEGA' },
            { label: 'LEVEL-α // ALPHA (核心权限)', value: 'ALPHA' },
            { label: 'REDACTED // 绝密封存', value: 'REDACTED' },
          ],
        },
        {
          name: 'isEncrypted',
          type: 'checkbox',
          defaultValue: false,
          label: 'Identity Encrypted / 启用加密脱敏展示',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'institute',
          type: 'relationship',
          relationTo: 'institutes',
          required: true,
          index: true,
          label: 'Affiliated Institute / 所属院所',
        },
        {
          name: 'order',
          type: 'number',
          required: true,
          defaultValue: 1,
          min: 1,
          max: 99,
          label: 'Carousel Order / 首页轮播顺序',
        },
      ],
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      required: false,
      label: 'Portrait / 肖像照片 (留空则渲染克莱因蓝科技网格肖像框)',
    },
    {
      name: 'dossier',
      type: 'textarea',
      required: true,
      label: 'Classified Dossier & Bio / 机密履历档案',
    },
    {
      name: 'researchFocus',
      type: 'array',
      required: true,
      label: 'Research Focus / 主攻研究领域',
      fields: [
        {
          name: 'topic',
          type: 'text',
          required: true,
        },
      ],
    },
  ],
}
