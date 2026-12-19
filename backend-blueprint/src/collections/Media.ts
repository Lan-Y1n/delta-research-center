import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'Media Asset / 媒体资产',
    plural: 'Media Assets / 媒体资产库',
  },
  access: {
    // Public showcase reads media freely; mutations require authenticated CMS admin
    read: () => true,
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  upload: {
    staticDir: 'media',
    // Strict raster allowlist — avoids SVG script vectors and removes need for RAM-heavy ClamAV
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],
     focalPoint: true,
    imageSizes: [
      {
        name: 'card',
        width: 800,
        height: 450,
        position: 'centre',
      },
      {
        name: 'portrait',
        width: 720,
        height: 960,
        position: 'centre',
      },
    ],
    adminThumbnail: 'card',
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Alt Text / 无障碍描述',
    },
    {
      name: 'classificationTag',
      type: 'text',
      defaultValue: 'DLT-VISUAL-ASSET',
      label: 'Asset Tag / 档案标识',
    },
  ],
}
