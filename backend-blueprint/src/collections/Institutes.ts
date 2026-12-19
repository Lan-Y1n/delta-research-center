import type { CollectionConfig } from 'payload'

export const Institutes: CollectionConfig = {
  slug: 'institutes',
  labels: {
    singular: 'Institute / 下属院所',
    plural: 'Institutes / 六大院所',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['code', 'name', 'slug', 'order'],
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
          name: 'name',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          label: 'Institute Name (ZH) / 院所名称',
        },
        {
          name: 'nameEn',
          type: 'text',
          required: true,
          label: 'Institute Name (EN) / 英文名称',
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          label: 'Route Slug / 路由标识 (e.g. physics)',
        },
        {
          name: 'code',
          type: 'text',
          required: true,
          unique: true,
          label: 'Division Code / 院所代号 (e.g. DLT-INST-01)',
        },
        {
          name: 'order',
          type: 'number',
          required: true,
          defaultValue: 1,
          min: 1,
          max: 99,
          label: 'Display Order / 排序权重',
        },
      ],
    },
    {
      name: 'icon',
      type: 'select',
      required: true,
      defaultValue: 'atom',
      label: 'Symbol Icon / 院所徽标',
      options: [
        { label: 'Atom (物理研究院)', value: 'atom' },
        { label: 'DNA Helix (生物研究院)', value: 'dna' },
        { label: 'Molecular Flask (化学研究院)', value: 'flask-conical' },
        { label: 'Sigma Manifold (数学研究院)', value: 'sigma' },
        { label: 'Axiom Compass (哲学研究院)', value: 'compass' },
        { label: 'Tactical Aegis (武装力量)', value: 'shield-alert' },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      label: 'Overview & Mandate / 院所简介与职能',
    },
    {
      name: 'researchDirectives',
      type: 'array',
      label: 'Core Research Directives / 核心研究方向',
      fields: [
        {
          name: 'directive',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'facilities',
      type: 'array',
      label: 'Key Facilities / 核心实验设施',
      fields: [
        {
          name: 'facility',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      name: 'coverImage',
      type: 'upload',
      relationTo: 'media',
      required: false,
      label: 'Key Visual / 视觉主图 (留空则渲染克莱因蓝科技网格占位图)',
    },
  ],
}
