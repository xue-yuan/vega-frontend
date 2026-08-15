<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { ShieldAlert, ArrowRight, Lock } from '@lucide/vue'

const route = useRoute()
const linkId = route.params.id as string
const redirectPath = (route.query.redirect as string) || ''

const resolveRedirect = (path: string): string | null => {
  if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return null

  try {
    const base = new URL(api.baseUrl)
    const target = new URL(path, base)
    return target.origin === base.origin ? target.href : null
  } catch {
    return null
  }
}

const password = ref('')
const isLoading = ref(false)
const errorMsg = ref('')

const handleVerify = async () => {
  if (!password.value) return

  try {
    isLoading.value = true
    errorMsg.value = ''

    const target = redirectPath ? resolveRedirect(redirectPath) : null

    await api.post(`/links/${linkId}/verify-password`, { password: password.value })

    if (target) {
      window.location.href = target
    } else if (redirectPath) {
      errorMsg.value = 'Verification successful, but the redirection path is invalid.'
    } else {
      errorMsg.value = 'Verification successful, but redirection path is missing.'
    }
  } catch (err: any) {
    errorMsg.value = err.message || 'Incorrect password. Access denied.'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div
    class="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6 relative font-sans"
  >
    <div
      class="absolute w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-[120px] -top-12 -left-12"
    ></div>
    <div
      class="absolute w-[400px] h-[400px] rounded-full bg-teal-500/5 blur-[120px] -bottom-12 -right-12"
    ></div>

    <Card
      class="w-full max-w-md bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-3xl p-4 shadow-2xl relative z-10"
    >
      <CardHeader class="text-center space-y-3">
        <div
          class="mx-auto bg-neutral-950 border border-neutral-800 p-4 rounded-full w-fit text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.1)]"
        >
          <Lock class="w-8 h-8 animate-pulse" />
        </div>
        <CardTitle class="text-2xl font-bold tracking-tight text-neutral-50"
          >Link Encrypted</CardTitle
        >
        <CardDescription class="text-neutral-400">
          This short link is password-protected. Please enter the password to gain access to the
          destination URL.
        </CardDescription>
      </CardHeader>

      <CardContent class="pt-4 space-y-4">
        <form @submit.prevent="handleVerify" class="space-y-4">
          <div class="space-y-2">
            <Input
              v-model="password"
              type="password"
              placeholder="Enter password..."
              class="w-full bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl py-6"
              autocomplete="current-password"
              required
              autofocus
            />
          </div>

          <Button
            type="submit"
            :disabled="isLoading || !password"
            class="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-semibold rounded-xl py-6 transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
          >
            {{ isLoading ? 'Verifying...' : 'Unlock Link' }}
            <ArrowRight v-if="!isLoading" class="w-4 h-4" />
          </Button>
        </form>

        <div
          v-if="errorMsg"
          class="flex items-center gap-2 text-rose-400 text-sm bg-rose-950/20 border border-rose-500/20 p-3 rounded-xl animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <ShieldAlert class="w-4 h-4 shrink-0" />
          <span>{{ errorMsg }}</span>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
