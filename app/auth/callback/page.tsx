"use client"
import { Suspense, useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { supabase } from "@/lib/supabase"

const C = { bg: "#0A1628", brand: "#6C47FF" }

function Spinner({ msg }: { msg: string }) {
  return (
    <div style={{ minHeight: "100vh", background: C.bg, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Inter,sans-serif" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 48, height: 48, borderRadius: "50%", border: `3px solid ${C.brand}`, borderTopColor: "transparent", animation: "spin 0.8s linear infinite", margin: "0 auto 20px" }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 16, margin: 0 }}>{msg}</p>
      </div>
    </div>
  )
}

function CallbackHandler() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [msg, setMsg] = useState("Confirming your email…")

  useEffect(() => {
    async function handle() {
      const code      = searchParams.get('code')
      const tokenHash = searchParams.get('token_hash')
      const type      = searchParams.get('type')

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code)
        if (error) {
          router.push('/auth/login?cerr=' + encodeURIComponent('Confirmation failed. Please try signing up again.'))
          return
        }
        await supabase.auth.signOut()
        router.push('/auth/login?confirmed=1')
        return
      }

      if (tokenHash && type) {
        const { error } = await (supabase.auth as any).verifyOtp({ token_hash: tokenHash, type })
        if (!error) {
          await supabase.auth.signOut()
          router.push('/auth/login?confirmed=1')
          return
        }
      }

      // Hash-based flow: detectSessionInUrl handles it, wait briefly then check
      setTimeout(async () => {
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          await supabase.auth.signOut()
          router.push('/auth/login?confirmed=1')
        } else {
          router.push('/auth/login')
        }
      }, 600)
    }

    handle()
  }, [router, searchParams])

  return <Spinner msg={msg} />
}

export default function CallbackPage() {
  return (
    <Suspense fallback={<Spinner msg="Loading…" />}>
      <CallbackHandler />
    </Suspense>
  )
}
