import { CollectionConfig } from 'payload'
import { notifyNewConsultation } from '@/services/notification'

export const Consultations: CollectionConfig = {
  slug: 'consultations',
  labels: {
    singular: 'Заявка на консультацию',
    plural: 'Заявки на консультации',
  },
  admin: {
    useAsTitle: 'name',
    group: 'Заявки',
    defaultColumns: ['name', 'phone', 'messenger', 'service', 'isActive'],
  },
  access: {
    create: () => true,
    read: ({ req: { user } }) => !!user,
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') {
          const contacts = await req.payload.findGlobal({ slug: 'contacts-global' })
          const adminUrl = `${process.env.NEXT_PUBLIC_PAYLOAD_URL}/admin/collections/consultations/${doc.id}`

          await notifyNewConsultation({
            payload: req.payload,
            consultation: doc,
            adminUrl,
            notifyEmail: contacts.email_notify,
          })
        }
        return doc
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      label: 'Имя',
      required: true,
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Телефон',
      required: true,
    },
    {
      name: 'email',
      type: 'text',
      label: 'Email',
      required: true,
    },
    {
      name: 'messenger',
      type: 'select',
      label: 'Мессенджер',
      required: true,
      options: ['whatsapp', 'telegram', 'max'],
    },
    {
      name: 'service',
      type: 'text',
      label: 'Услуга/Гайд',
      required: true,
    },
    {
      name: 'request',
      type: 'textarea',
      label: 'Запрос',
      required: true,
    },
    {
      name: 'isActive',
      label: 'Обработана',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'utm',
      type: 'group',
      label: 'Источник перехода (UTM)',
      admin: {
        description: 'Заполняется автоматически при наличии UTM-меток или внешнего реферера',
      },
      fields: [
        {
          name: 'utm_source',
          type: 'text',
          label: 'Источник (utm_source)',
        },
        {
          name: 'utm_medium',
          type: 'text',
          label: 'Канал (utm_medium)',
        },
        {
          name: 'utm_campaign',
          type: 'text',
          label: 'Кампания (utm_campaign)',
        },
        {
          name: 'utm_content',
          type: 'text',
          label: 'Объявление (utm_content)',
        },
        {
          name: 'utm_term',
          type: 'text',
          label: 'Ключевое слово (utm_term)',
        },
        {
          name: 'yclid',
          type: 'text',
          label: 'Яндекс Директ (yclid)',
        },
        {
          name: 'landingPage',
          type: 'text',
          label: 'Страница входа',
        },
        {
          name: 'referrer',
          type: 'text',
          label: 'Реферер',
        },
      ],
    },
  ],
}
