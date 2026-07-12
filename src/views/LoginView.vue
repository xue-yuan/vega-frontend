<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Link2, Copy, Check, Shield, BarChart3, Settings } from '@lucide/vue'

const router = useRouter()
const authStore = useAuthStore()

const inputUrl = ref('')
const isLoading = ref(false)
const errorMsg = ref('')
const generatedLink = ref<any>(null)
const copied = ref(false)

const handleCredentialResponse = async (response: any) => {
  try {
    isLoading.value = true
    errorMsg.value = ''
    const res = await api.post('/auth/google', { credential: response.credential })
    authStore.login(res.token, res.user)
    router.push('/dashboard')
  } catch (err: any) {
    errorMsg.value = err.message || 'Google authentication failed.'
  } finally {
    isLoading.value = false
  }
}

onMounted(() => {
  const checkGoogle = setInterval(() => {
    // @ts-ignore
    if (window.google) {
      clearInterval(checkGoogle)
      // @ts-ignore
      window.google.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
      })
      // @ts-ignore
      window.google.accounts.id.renderButton(document.getElementById('google-signin-btn'), {
        theme: 'outline',
        size: 'large',
        width: '100%',
        shape: 'pill',
      })
    }
  }, 100)
})

const handleShorten = async () => {
  if (!inputUrl.value) return
  try {
    isLoading.value = true
    errorMsg.value = ''
    generatedLink.value = null
    const res = await api.post('/links', { original_url: inputUrl.value })
    generatedLink.value = res
  } catch (err: any) {
    errorMsg.value = err.message || 'Failed to shorten link.'
  } finally {
    isLoading.value = false
  }
}

const copyToClipboard = () => {
  if (!generatedLink.value) return
  const url = `${api.baseUrl}/r/${generatedLink.value.hash}`
  navigator.clipboard.writeText(url)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 2000)
}
</script>

<template>
  <div
    class="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col items-center justify-start py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-emerald-500/30 selection:text-emerald-300"
  >
    <div class="w-full max-w-4xl text-center space-y-6 mb-12">
      <div class="flex items-center justify-center gap-2 mb-6">
        <div
          class="bg-gradient-to-tr from-emerald-500 to-teal-400 p-2 rounded-xl text-neutral-950 font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)]"
        >
          <Link2 class="w-6 h-6 stroke-[2.5]" />
        </div>
        <span
          class="text-2xl font-bold tracking-tight bg-gradient-to-r from-neutral-50 via-neutral-200 to-neutral-400 bg-clip-text text-transparent"
        >
          Vega
        </span>
      </div>

      <h1
        class="text-4xl md:text-5xl font-extrabold tracking-tight leading-[1.1] bg-gradient-to-br from-neutral-50 to-neutral-400 bg-clip-text text-transparent"
      >
        Make your links
        <span class="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent"
          >clean</span
        >
        &
        <span class="bg-gradient-to-r from-teal-300 to-emerald-400 bg-clip-text text-transparent"
          >powerful</span
        >.
      </h1>

      <p class="text-neutral-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
        Vega is an advanced URL shortener designed with speed, custom branding, and detailed
        analytics in mind. Secure your links and personalize your identity.
      </p>
    </div>

    <div class="w-full max-w-4xl flex flex-col gap-8">
      <div
        class="bg-neutral-900/60 backdrop-blur-md border border-neutral-800/80 p-6 rounded-2xl shadow-xl space-y-4"
      >
        <h3 class="text-base font-semibold text-neutral-200 flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Shorten a link instantly
        </h3>

        <div class="flex gap-2">
          <Input
            v-model="inputUrl"
            placeholder="Paste your long URL here..."
            class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
            @keyup.enter="handleShorten"
          />
          <Button
            @click="handleShorten"
            :disabled="isLoading || !inputUrl"
            class="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-semibold rounded-xl px-6 transition-all duration-300 shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20"
          >
            {{ isLoading ? 'Shortening...' : 'Shorten' }}
          </Button>
        </div>

        <div
          v-if="generatedLink"
          class="space-y-2 animate-in fade-in slide-in-from-bottom-2 duration-300"
        >
          <div
            class="bg-emerald-950/20 border border-emerald-500/20 p-4 rounded-xl flex items-center justify-between gap-4"
          >
            <div class="truncate">
              <span class="text-xs text-emerald-400 block font-medium mb-0.5"
                >Your Shortened Link</span
              >
              <a
                :href="`${api.baseUrl}/r/${generatedLink.hash}`"
                target="_blank"
                class="text-emerald-300 font-semibold hover:underline truncate"
              >
                {{ api.baseUrl }}/r/{{ generatedLink.hash }}
              </a>
            </div>
            <Button
              size="icon"
              variant="ghost"
              class="shrink-0 hover:bg-emerald-500/10 text-emerald-400"
              @click="copyToClipboard"
            >
              <Check v-if="copied" class="w-4 h-4 text-emerald-400" />
              <Copy v-else class="w-4 h-4" />
            </Button>
          </div>
        </div>

        <p v-if="errorMsg && !generatedLink" class="text-rose-400 text-sm">
          {{ errorMsg }}
        </p>
      </div>

      <div class="flex justify-center relative overflow-hidden">
        <div
          class="absolute -right-32 -top-32 w-96 h-96 bg-emerald-500/5 rounded-full blur-[120px]"
        ></div>

        <Card
          class="w-full bg-neutral-900/40 border-neutral-800/80 backdrop-blur-xl rounded-3xl p-6 shadow-2xl relative z-10"
        >
          <CardHeader class="space-y-2 text-center p-0 mb-6">
            <CardTitle class="text-2xl font-bold tracking-tight text-neutral-50"
              >Join Vega</CardTitle
            >
            <CardDescription class="text-neutral-400">
              Unlock custom route IDs (@username), password protection, custom Open Graph previews,
              and detailed analytics.
            </CardDescription>
          </CardHeader>
          <CardContent class="space-y-6 p-0">
            <div
              class="grid grid-cols-1 md:grid-cols-3 gap-6 bg-neutral-950/40 p-5 rounded-2xl border border-neutral-800/30"
            >
              <div class="flex items-start gap-3">
                <Settings class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span class="text-sm font-semibold text-neutral-200 block"
                    >Custom Domain Routes</span
                  >
                  <span class="text-xs text-neutral-400"
                    >Own your space with custom links like <code>/@john/promo</code></span
                  >
                </div>
              </div>
              <div class="flex items-start gap-3">
                <Shield class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span class="text-sm font-semibold text-neutral-200 block"
                    >Password Protection</span
                  >
                  <span class="text-xs text-neutral-400"
                    >Lock links with passwords for secure sharing</span
                  >
                </div>
              </div>
              <div class="flex items-start gap-3">
                <BarChart3 class="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <span class="text-sm font-semibold text-neutral-200 block"
                    >Analytics Dashboard</span
                  >
                  <span class="text-xs text-neutral-400"
                    >Track click trends, OS, browsers, and referrers</span
                  >
                </div>
              </div>
            </div>

            <div class="space-y-4 pt-2">
              <div class="relative flex py-2 items-center">
                <div class="flex-grow border-t border-neutral-800"></div>
                <span
                  class="flex-shrink mx-4 text-neutral-500 text-xs uppercase tracking-wider font-semibold"
                  >Sign in with Google</span
                >
                <div class="flex-grow border-t border-neutral-800"></div>
              </div>

              <div class="flex justify-center w-full min-h-[44px]">
                <div id="google-signin-btn" class="w-full"></div>
              </div>

              <p v-if="errorMsg" class="text-rose-400 text-sm text-center">
                {{ errorMsg }}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>

    <div class="text-xs text-neutral-500 text-center mt-16">
      &copy; 2026 Vega. Developed with Go & Vue 3.
    </div>
  </div>
</template>
