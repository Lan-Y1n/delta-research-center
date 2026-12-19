import type { CollectionConfig } from 'payload'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: {
    singular: 'Research Project / 科研项目',
    plural: 'Research Projects / 科研档案库',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['projectCode', 'name', 'institute', 'status', 'progress', 'featured'],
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
          name: 'projectCode',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          label: 'Project ID / 项目编号 (e.g. DLT-PRJ-001)',
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: '研发中',
          index: true,
          label: 'Security & Lifecycle Status / 项目状态',
          options: [
            { label: '绝密 // TOP SECRET', value: '绝密' },
            { label: '研发中 // ACTIVE R&D', value: '研发中' },
            { label: '封存 // CONTAINED', value: '封存' },
            { label: '已归档 // ARCHIVED', value: '已归档' },
          ],
        },
        {
          name: 'progress',
          type: 'number',
          required: true,
          defaultValue: 0,
          min: 0,
          max: 100,
          label: 'Completion Progress (%) / 研发进度 (0-100)',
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
          label: 'Project Name (ZH) / 项目名称',
        },
        {
          name: 'nameEn',
          type: 'text',
          required: true,
          label: 'Project Codename (EN) / 英文立项代号',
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
          label: 'Lead Institute / 主导院所',
        },
        {
          name: 'leadPersonnel',
          type: 'relationship',
          relationTo: 'personnel',
          required: false,
          label: 'Principal Investigator / 项目首席负责人',
        },
      ],
    },
    {
      name: 'featured',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      label: 'Featured on Home Page / 首页重点展示',
    },
    {
      name: 'abstract',
      type: 'textarea',
      required: true,
      label: 'Project Abstract / 立项摘要与机密说明',
    },
    {
      name: 'thumbnail',
      type: 'upload',
      relationTo: 'media',
      required: false,
      label: 'Project Thumbnail / 项目缩略图 (留空则渲染克莱因蓝科技网格图)',
    },
  ],
}
