'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Loader2, MailCheck } from 'lucide-react'
import { AuthShell } from '@/components/auth/AuthShell'
import { GoogleButton } from '@/components/auth/google-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'

/**
 * "Forgot password". With SMTP set up it emails a one-hour link; without it,
 * it says so plainly and offers Google sign-in and the contact page instead
 * of a form that would never deliver anything.
 */
function ForgotForm() {
  const sp = useSearchParams()
  const [email, setEmail] = useState(sp.get('email') ?? '')
  const [emailReset, setEmailReset] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const [err, setErr] = useState('')
  const [wait, setWait] = useState(0)

  useEffect(() => {
    api.get('/auth/providers').then((r) => setEmailReset(Boolean(r.data?.emailReset))).catch(() => setEmailReset(false))
  }, [])

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setErr('')
    const clean = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return setErr('Enter the email address you signed up with.')
    setBusy(true)
    try {
      await api.post('/auth/forgot-password', { email: clean })
      setSentTo(clean)
      setWait(60)
    } catch (error: any) {
      const m = error?.response?.data?.message
      setErr(error?.response?.status === 429 ? 'Too many tries. Wait a few minutes and try again.' : typeof m === 'string' ? m : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <AuthShell>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><MailCheck className="h-6 w-6" /></span>
        <h1 className="mt-4 text-2xl font-bold">Check your email</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          If <span className="font-semibold text-foreground">{sentTo}</span> has an account, a link to choose a new password is on its way. It works for one hour.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Nothing after a few minutes? Look in Spam or Promotions.</p>
        <Button variant="outline" className="mt-6 h-11 w-full" onClick={() => submit()} disabled={busy || wait > 0}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {wait > 0 ? `Send again in ${wait}s` : 'Send the link again'}
        </Button>
        <button type="button" onClick={() => { setSentTo(''); setWait(0) }} className="mt-3 w-full text-center text-sm text-primary hover:underline">
          Use a different email
        </button>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1 className="text-center text-2xl font-bold">Forgot your password?</h1>
      {emailReset === null ? (
        <div className="mt-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : emailReset ? (
        <>
          <p className="mt-1 text-center text-sm text-muted-foreground">Enter your email and we will send you a link to choose a new one.</p>
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoFocus disabled={busy} className="h-11" />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Button type="submit" className="h-11 w-full" disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Email me a link
            </Button>
          </form>
        </>
      ) : (
        <>
          <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">
            If you signed up with Google, just continue with Google. Otherwise send us a message from your registered email or mobile and we will reset it for you.
          </p>
          <div className="mt-6 space-y-3">
            <GoogleButton next="/trips" />
            <Button className="h-11 w-full" asChild>
              <Link href="/contact">Contact us</Link>
            </Button>
          </div>
        </>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it? <Link href="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>
      </p>
    </AuthShell>
  )
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f6f6]" />}>
      <ForgotForm />
    </Suspense>
  )
}
