'use client'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CheckCircle, Loader2, Send } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import z from 'zod'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { submitConsultation } from './actions'
import { SmartCaptcha } from '@yandex/smart-captcha'
import { redirect } from 'next/navigation'
import { reachGoal } from '@/lib/analytics/metrika'
import { getStoredUtm } from '@/lib/analytics/utm'

const formSchema = z.object({
  name: z.string().min(2, 'Имя должно содержать не менее 2 символов'),
  phone: z
    .string()
    .min(1, 'Введите номер телефона')
    .regex(/^\+?[\d\s\-()]{10,}$/, 'Введите корректный номер телефона'),
  email: z.email('Введите корректный email'),
  messenger: z.enum(['whatsapp', 'telegram', 'max'], 'Выберите мессенджер'),
  guide: z.string().min(1, 'Выберите сервис'),
  terms: z.boolean().refine((val) => val === true, {
    error: 'Необходимо принять условия политики конфиденциальности',
  }),
  captchaToken: z.string().min(1, 'Пожалуйста, подтвердите, что вы не робот'),
})

export type FormData = z.infer<typeof formSchema>

interface FormProps {
  guideName: string
}

export default function GuideForm({ guideName }: FormProps) {
  const isDev = process.env.NODE_ENV === 'development'
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [captchaResetKey, setCaptchaResetKey] = useState(0)

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      phone: '',
      email: '',
      messenger: undefined,
      guide: '',
      terms: false,
      captchaToken: isDev ? 'dev-bypass' : '',
    },
  })

  useEffect(() => {
    if (guideName) {
      setValue('guide', guideName)
    }
  }, [guideName, setValue])

  const onSubmit = async (data: FormData) => {
    const utm = getStoredUtm()
    const result = await submitConsultation(data, utm ?? undefined)

    if (result.success) {
      reachGoal('guide_order_submit', {
        guide: guideName,
        ...(utm?.utm_source ? { utm_source: utm.utm_source } : {}),
        ...(utm?.utm_campaign ? { utm_campaign: utm.utm_campaign } : {}),
      })
      setSubmitted(true)
      setError(null)
    } else {
      setError(result.error || 'Что-то пошло не так')
      setCaptchaResetKey((prev) => prev + 1)
    }
  }

  const handleReset = () => {
    reset()
    setSubmitted(false)
    setError(null)
    setCaptchaResetKey((prev) => prev + 1)
    if (guideName) {
      redirect('/')
    }
  }

  if (submitted) {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-8 h-8 text-green-500" />
        </div>
        <h3 className="font-heading text-2xl mb-2">Заявка на заказ отправлена!</h3>
        <p className="text-gray-700 mb-6">Спасибо! Я свяжусь с вами в ближайшее время.</p>
        <Button onClick={handleReset} variant={'outline'}>
          Вернуться на главную страницу
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <FieldGroup className="grid grid-cols-1 gap-4">
        <Field>
          <FieldLabel htmlFor="input-name">Имя</FieldLabel>
          <Input
            id="input-name"
            type="text"
            placeholder="Ваше имя"
            className="ym-hide-content"
            {...register('name')}
          ></Input>
          <FieldError errors={[errors.name]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="input-phone">Телефон</FieldLabel>
          <Input
            id="input-phone"
            type="tel"
            placeholder="+7 (___) ___-__-__"
            className="ym-hide-content"
            {...register('phone')}
          ></Input>
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="input-email">Email</FieldLabel>
          <Input
            id="input-email"
            type="email"
            placeholder="your@email.com"
            className="ym-hide-content"
            {...register('email')}
          ></Input>
          <FieldError errors={[errors.email]} />
        </Field>
        <Field>
          <FieldLabel>Мессенджер</FieldLabel>
          <Controller
            name="messenger"
            control={control}
            render={({ field }) => (
              <Select value={field.value ?? ''} onValueChange={field.onChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите мессенджер"></SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Мессенджер</SelectLabel>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="telegram">Telegram</SelectItem>
                    <SelectItem value="max">Макс</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.messenger]} />
        </Field>
      </FieldGroup>
      <FieldGroup>
        <Field orientation={'horizontal'}>
          <Controller
            name="terms"
            control={control}
            render={({ field }) => (
              <Checkbox
                id="terms-checkbox"
                checked={field.value}
                onCheckedChange={field.onChange}
              ></Checkbox>
            )}
          />

          <FieldLabel htmlFor="terms-checkbox">
            <span>
              Я согласен(а) c{' '}
              <Link
                href="/privacy"
                className="text-green-600 underline transition-colors hover:text-green-500"
              >
                Политикой конфиндециальности
              </Link>{' '}
              и даю{' '}
              <Link
                href="/consent"
                className="text-green-600 underline transition-colors hover:text-green-500"
              >
                согласие на обработку персональных данных
              </Link>
            </span>
          </FieldLabel>
        </Field>
        <FieldError errors={[errors.terms]} />
        {!isDev && (
          <Field>
            <Controller
              name="captchaToken"
              control={control}
              render={({ field }) => (
                <SmartCaptcha
                  sitekey={process.env.NEXT_PUBLIC_SMARTCAPTCHA_CLIENT_KEY || ''}
                  key={captchaResetKey}
                  onSuccess={(token) => field.onChange(token)}
                  onTokenExpired={() => field.onChange('')}
                />
              )}
            ></Controller>
          </Field>
        )}
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <Field>
          <Button type="submit" size={'xl'}>
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            {isSubmitting ? 'Отправляем...' : 'Заказать гайд'}
          </Button>
        </Field>
      </FieldGroup>
    </form>
  )
}
