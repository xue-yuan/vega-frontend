<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Calendar, Globe, Lock, Settings, Tags, Trash2, TrendingUp, Upload } from '@lucide/vue'
import { UTM_FIELDS, applyUtm } from '@/lib/utm'
import type { LinkForm } from '@/lib/links'

/**
 * The per-feature detail panels shared by the create card and the edit dialog.
 * Both drive the same LinkForm, so the markup lives here once instead of being
 * duplicated with slightly different class names on each side.
 */
const form = defineModel<LinkForm>({ required: true })

withDefaults(defineProps<{ mode?: 'create' | 'edit' }>(), { mode: 'create' })

const emit = defineEmits<{ uploadImage: [event: Event] }>()

const addABDestination = () => form.value.abDestinations.push({ url: '', weight: 50 })
const removeABDestination = (index: number) => form.value.abDestinations.splice(index, 1)
const addGeoRule = () => form.value.geoRules.push({ country_code: '', url: '' })
const removeGeoRule = (index: number) => form.value.geoRules.splice(index, 1)

// Shows the destination exactly as it will be stored, so the effect of a UTM
// field is visible before the link is saved.
const taggedPreview = computed(() => applyUtm(form.value.originalUrl, form.value.utm))
</script>

<template>
  <div class="space-y-4">
    <div
      v-if="form.enablePassword"
      class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Lock class="w-3.5 h-3.5" /> Password Protection
      </div>
      <label
        v-if="mode === 'edit'"
        class="flex items-center gap-2 text-sm text-neutral-300 cursor-pointer"
      >
        <input type="checkbox" v-model="form.clearPassword" class="accent-emerald-500 h-4 w-4" />
        Clear password / make public
      </label>
      <Input
        v-if="!form.clearPassword"
        v-model="form.password"
        type="password"
        :placeholder="
          mode === 'edit' ? 'Enter a new password to change it...' : 'Enter link password...'
        "
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
      />
      <span v-if="mode === 'edit'" class="text-xs text-neutral-500 block">
        Leave blank to keep the current password.
      </span>
    </div>

    <div
      v-if="form.enableOg"
      class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Globe class="w-3.5 h-3.5" /> Social Preview Metadata
      </div>
      <Input
        v-model="form.ogTitle"
        placeholder="OG Title (e.g. My Website)"
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
      />
      <Input
        v-model="form.ogDescription"
        placeholder="OG Description (e.g. Visit my short URL)"
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
      />
      <div class="flex items-center gap-2">
        <Input
          v-model="form.ogImage"
          placeholder="OG Image URL (https://...)"
          class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl flex-1 text-sm h-10"
        />
        <label
          class="bg-neutral-900 hover:bg-neutral-850 text-neutral-300 hover:text-emerald-400 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border border-neutral-800 flex items-center gap-1 shrink-0 h-10 select-none transition-colors"
        >
          <Upload class="w-3.5 h-3.5" />
          <span>Upload</span>
          <input
            type="file"
            accept="image/*"
            class="hidden"
            @change="emit('uploadImage', $event)"
          />
        </label>
      </div>
    </div>

    <div
      v-if="form.enableExpiration"
      class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Calendar class="w-3.5 h-3.5" /> Link Expiration
      </div>
      <Input
        v-model="form.expiresAt"
        type="datetime-local"
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-neutral-300"
      />
      <span class="text-xs text-neutral-500 block">
        Choose the date and time when this link becomes invalid.
      </span>
    </div>

    <div
      v-if="form.enableExpiration || form.enableOneTime"
      class="space-y-2 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2">
        Fallback URL (Optional)
      </div>
      <Input
        v-model="form.fallbackUrl"
        placeholder="https://example.com/fallback-page"
        class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl"
      />
      <span class="text-xs text-neutral-500 block">
        Where to redirect visitors after this link expires or is burned.
      </span>
    </div>

    <div
      v-if="form.enableUtm"
      class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Tags class="w-3.5 h-3.5" /> UTM Campaign Tags
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div v-for="field in UTM_FIELDS" :key="field.key" class="space-y-1">
          <label class="text-[11px] font-semibold text-neutral-400">
            {{ field.label }}
            <span class="text-neutral-600 font-normal">· {{ field.hint }}</span>
          </label>
          <Input
            v-model="form.utm[field.key]"
            :placeholder="field.placeholder"
            class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
          />
        </div>
      </div>
      <div class="space-y-1">
        <div class="text-[11px] font-semibold text-neutral-400">Tagged destination</div>
        <code
          class="block text-[11px] text-emerald-300/80 bg-neutral-950 border border-neutral-850 rounded-xl px-3 py-2 break-all"
        >
          {{ taggedPreview || 'Enter a destination URL above' }}
        </code>
      </div>
      <span class="text-xs text-neutral-500 block">
        These are written into the destination URL, which is where analytics tools read them from.
        Switching this off strips them again.
      </span>
    </div>

    <div
      v-if="form.isABTest"
      class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <TrendingUp class="w-3.5 h-3.5" /> Split Destinations
      </div>
      <div
        v-for="(dest, index) in form.abDestinations"
        :key="index"
        class="flex gap-2 items-center"
      >
        <Input
          v-model="dest.url"
          placeholder="Destination URL (https://...)"
          class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
        />
        <Input
          v-model="dest.weight"
          type="number"
          min="1"
          placeholder="Weight"
          class="w-20 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm"
        />
        <Button
          v-if="form.abDestinations.length > 2"
          variant="ghost"
          size="icon"
          class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
          @click="removeABDestination(index)"
        >
          <Trash2 class="w-4 h-4" />
        </Button>
      </div>
      <Button
        variant="outline"
        size="sm"
        class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
        @click="addABDestination"
      >
        + Add Destination
      </Button>
      <span class="text-xs text-neutral-500 block">
        Weights are relative. Analytics reports clicks per destination so you can see which wins.
      </span>
    </div>

    <div
      v-if="form.enableDevice"
      class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Settings class="w-3.5 h-3.5" /> Device Redirection
      </div>
      <div class="space-y-1">
        <label class="text-[11px] font-semibold text-neutral-400">iOS Destination</label>
        <Input
          v-model="form.iosUrl"
          placeholder="Redirect iOS users to... (https://...)"
          class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
        />
      </div>
      <div class="space-y-1">
        <label class="text-[11px] font-semibold text-neutral-400">Android Destination</label>
        <Input
          v-model="form.androidUrl"
          placeholder="Redirect Android users to... (https://...)"
          class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
        />
      </div>
      <div class="space-y-1">
        <label class="text-[11px] font-semibold text-neutral-400">Desktop Destination</label>
        <Input
          v-model="form.desktopUrl"
          placeholder="Redirect Desktop users to... (https://...)"
          class="bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
        />
      </div>
    </div>

    <div
      v-if="form.isGeoTargeted"
      class="space-y-3 p-4 bg-neutral-950/30 border border-neutral-850 rounded-xl animate-in slide-in-from-top-2 duration-200"
    >
      <div
        class="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2"
      >
        <Globe class="w-3.5 h-3.5" /> Geo-Targeting Rules
      </div>
      <div v-for="(rule, index) in form.geoRules" :key="index" class="flex gap-2 items-center">
        <Input
          v-model="rule.country_code"
          placeholder="US"
          maxlength="2"
          class="w-32 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-center text-sm font-semibold uppercase"
        />
        <Input
          v-model="rule.url"
          placeholder="Redirection URL (https://...)"
          class="flex-1 bg-neutral-950 border-neutral-800 focus-visible:ring-emerald-500/50 rounded-xl text-sm"
        />
        <Button
          variant="ghost"
          size="icon"
          class="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 shrink-0"
          @click="removeGeoRule(index)"
        >
          <Trash2 class="w-4 h-4" />
        </Button>
      </div>
      <Button
        variant="outline"
        size="sm"
        class="w-full border-neutral-800 text-neutral-300 hover:text-emerald-400 hover:border-emerald-500/20"
        @click="addGeoRule"
      >
        + Add Geo Rule
      </Button>
    </div>
  </div>
</template>
