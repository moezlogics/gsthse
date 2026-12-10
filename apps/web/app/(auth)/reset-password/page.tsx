'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { AuthShell } from '@/components/auth/AuthShell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'

/** Lands from the emailed link (?token=) and sets the new password. */
function ResetForm() {
  const sp = useSearchParams()
  const router = useRouter()
  const token = sp.get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [dead, setDead] = useState(!/^[a-f0-9]{64}$/.test(token))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (password.length < 6) return setErr('Use at least 6 characters.')
    if (password !== confirm) return setErr('The two passwords do not match.')
    setBusy(true)
    try {
      const { data } = await api.post('/auth/reset-password', { token, password })
      router.replace(`/login?reset=1&email=${encodeURIComponent(data?.email ?? '')}`)
    } catch (error: any) {
      const m = error?.response?.data?.message
      if (typeof m === 'string' && /expired|not valid|used/i.test(m)) setDead(true)
      setErr(typeof m === 'string' ? m : 'Something went wrong. Try again.')
      setBusy(false)
    }
  }

  if (dead) {
    return (
      <AuthShell>
        <h1 className="text-center text-2xl font-bold">This link has expired</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-muted-foreground">Reset links work once, for one hour. Ask for a new one and use the latest email.</p>
        <Button className="mt-6 h-11 w-full" asChild><Link href="/forgot-password">Send me a new link</Link></Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1 className="text-center text-2xl font-bold">Choose a new password</h1>
      <p className="mt-1 text-center text-sm text-muted-foreground">At least 6 characters. You will sign in with it next.</p>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">New password</Label>
            <button type="button" onClick={() => setShow(!show)} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              {show ? <><EyeOff className="h-3.5 w-3.5" /> Hide</> : <><Eye className="h-3.5 w-3.5" /> Show</>}
            </button>
          </div>
          <Input id="password" type={show ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" autoFocus disabled={busy} className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm">Type it again</Label>
          <Input id="confirm" type={show ? 'text' : 'password'} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" disabled={busy} className="h-11" />
        </div>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <Button type="submit" className="h-11 w-full" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save new password
        </Button>
      </form>
    </AuthShell>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f4f6f6]" />}>
      <ResetForm />
    </Suspense>
  )
}
