'use client'

import { Suspense, useEffect, useState } from 'react'
import { BrandLogo } from '@/components/BrandLogo'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import * as z from 'zod'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/auth-context'
import { cityApi } from '@/lib/api'
import { safeNextUrl } from '@/lib/auth-intent'
import { GoogleButton } from '@/components/auth/google-button'
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { resolved } from '@/lib/site-settings';
import { CityPicker } from '@/components/ui/city-picker'

export const dynamic = 'force-dynamic'

/**
 * Keep this in step with RegisterDto on the API.
 *
 * Six characters, nothing else. The form previously asked for six while the
 * server demanded eight, so a seven-character password passed validation here
 * and then failed server-side with an unexplained error. There is no
 * "confirm password" field by design — the show/hide toggle does the same job
 * with half the typing.
 */
const registerSchema = z.object({
  name: z.string().min(2, { message: 'Please enter your name' }),
  email: z.string().email({ message: 'Please enter a valid email address' }),
  password: z.string().min(6, { message: 'Use at least 6 characters' }),
  // Agents and agencies are listed on their city's property dealers page.
  city: z.string().min(1, { message: 'Choose the city you work in' }),
})

type FormValues = z.infer<typeof registerSchema>

function RegisterForm() {
  const router = useRouter()
  const { siteName } = resolved(useSiteSettings())
  const searchParams = useSearchParams()
  const { registerAndSignIn } = useAuth()

  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [cities, setCities] = useState<{ _id: string; name: string }[]>([])

  useEffect(() => {
    cityApi
      .getNames()
      .then((rows) => setCities([...rows].sort((a, b) => a.name.localeCompare(b.name))))
      .catch(() => setCities([]))
  }, [])

  const form = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', city: '' },
  })

  async function onSubmit(values: FormValues) {
    setIsLoading(true)
    try {
      /*
       * Create the account, sign in, and send no role.
       *
       * This used to `router.push('/login')` after registering — so the
       * reward for signing up was a login form asking for the password you
       * had just chosen. The API already returns a token from /auth/register.
       *
       * The form also used to ask "find a property or list one?" and send
       * USER or AGENT. Tenants need no account at all now — phone numbers and
       * WhatsApp are open to everyone — so whoever is filling this in wants
       * to post, and the API makes every new account an AGENT on the Free plan.
       */
      await registerAndSignIn({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        city: values.city,
      })

      toast.success(`Welcome to ${siteName}`, {
        description: 'Your account is ready — you can list a property right away.',
      })

      router.replace(safeNextUrl(searchParams.get('next')))
      router.refresh()
    } catch (error) {
      const response = (error as { response?: { status?: number; data?: { message?: string | string[] } } }).response
      const status = response?.status
      const message = response?.data?.message

      if (status === 429) {
        toast.error('Too many attempts', {
          description: 'Sign-up is limited to a few tries a minute. Wait a moment and try again.',
        })
        return
      }

      // Already registered → the login page, with the email carried over.
      if (status === 409 || /already exists/i.test(String(message))) {
        // A Google account has no password to enter — the message says to use the button.
        const google = /google/i.test(String(message))
        toast.error('You already have an account', {
          description: google
            ? 'This email signs in with Google — use "Continue with Google". You can set a password from My Account.'
            : 'Signing you in instead — just enter your password.',
        })
        router.push(`/login?email=${encodeURIComponent(values.email.trim().toLowerCase())}`)
        return
      }

      toast.error('Could not create your account', {
        description:
          (Array.isArray(message) ? message[0] : message) ??
          'Please check your details and try again.',
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f4f6f6] px-4 py-10">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-0 h-64 bg-navy" />
      <Link href="/" aria-label="GuestHouse.com.pk home" className="relative mb-5 rounded-2xl bg-white px-3 py-2 shadow-sm">
        <BrandLogo />
      </Link>
      <Card className="relative w-full max-w-md rounded-3xl border-slate-200/80 shadow-[0_24px_60px_-30px_rgba(11,59,58,0.6)]">
        <CardHeader className="space-y-1">
          <CardTitle className="text-center text-2xl font-bold">Create your account</CardTitle>
          <CardDescription className="text-center">
            List properties, manage photos and track enquiries.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Nothing to fill in at all, for anyone who would rather not. */}
          <GoogleButton label="Sign up with Google" next={searchParams.get('next')} disabled={isLoading} />

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input
                id="name"
                placeholder="Muhammad Ali"
                autoComplete="name"
                {...form.register('name')}
                disabled={isLoading}
                className="h-11"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="city">Your city</Label>
              <CityPicker
                id="city"
                options={cities.map((c) => ({ value: c._id, label: c.name }))}
                value={form.watch('city')}
                onChange={(v) => form.setValue('city', v, { shouldValidate: true })}
                disabled={isLoading}
                placeholder={cities.length ? 'Type your city — e.g. Lahore' : 'Loading cities…'}
                ariaLabel="Your city"
                inputClassName="h-11 w-full rounded-md border border-input bg-background text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              />
              {form.formState.errors.city ? (
                <p className="text-sm text-destructive">{form.formState.errors.city.message}</p>
              ) : (
                <p className="text-xs text-muted-foreground">The city your guest house is in.</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                {...form.register('email')}
                disabled={isLoading}
                className="h-11"
              />
              {form.formState.errors.email && (
                <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {showPassword ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" /> Show
                    </>
                  )}
                </button>
              </div>
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                {...form.register('password')}
                disabled={isLoading}
                className="h-11"
              />
              {form.formState.errors.password && (
                <p className="text-sm text-destructive">{form.formState.errors.password.message}</p>
              )}
            </div>

            <Button type="submit" className="h-11 w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating your account…
                </>
              ) : (
                'Create account'
              )}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 text-center text-sm text-muted-foreground">
          <div>
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-primary hover:underline">
              Sign in
            </Link>
          </div>
          <div className="text-xs">
            By signing up you agree to our{' '}
            <Link href="/terms" className="hover:underline">
              Terms of Service
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            .
          </div>
        </CardFooter>
      </Card>
    </div>
  )
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-muted/40" />}>
      <RegisterForm />
    </Suspense>
  )
}
