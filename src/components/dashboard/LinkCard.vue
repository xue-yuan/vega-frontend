<script setup lang="ts">
import { computed } from 'vue'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  BarChart3,
  Calendar,
  Check,
  Copy,
  Edit2,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  MoreVertical,
  Pause,
  Play,
  QrCode,
  Smartphone,
  Trash2,
  TrendingUp,
  Unlock,
  Zap,
} from '@lucide/vue'
import { linkPath, linkStatus, linkUrl, type ShortLink } from '@/lib/links'
import { tagColorClass } from '@/lib/organize'

const props = withDefaults(
  defineProps<{
    link: ShortLink
    routeId?: string | null
    copied: boolean
    selected?: boolean
  }>(),
  { routeId: null, selected: false },
)

defineEmits<{
  copy: [link: ShortLink]
  edit: [link: ShortLink]
  qr: [link: ShortLink]
  analytics: [link: ShortLink]
  remove: [link: ShortLink]
  toggleActive: [link: ShortLink]
  toggleSelected: [link: ShortLink]
}>()

const fullUrl = computed(() => linkUrl(props.link, props.routeId))
const status = computed(() => linkStatus(props.link))
const shortPath = computed(() => linkPath(props.link, props.routeId))
</script>

<template>
  <div
    class="group relative bg-neutral-950/60 border rounded-xl p-5 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/5 hover:bg-neutral-950/80 flex flex-col justify-between"
    :class="[
      selected
        ? 'border-emerald-500/50 bg-emerald-950/10'
        : 'border-neutral-800/60 hover:border-emerald-500/30',
      { 'opacity-60': status === 'paused' || status === 'burned' },
    ]"
  >
    <div>
      <div class="flex items-center justify-between mb-2.5 gap-2">
        <input
          type="checkbox"
          :checked="selected"
          class="accent-emerald-500 h-3.5 w-3.5 shrink-0 cursor-pointer"
          :aria-label="`Select ${shortPath}`"
          @change="$emit('toggleSelected', link)"
        />
        <a
          :href="fullUrl"
          target="_blank"
          rel="noopener"
          class="text-emerald-400 hover:text-emerald-300 font-bold text-sm tracking-tight truncate transition-colors flex-1 min-w-0 flex items-center gap-1.5"
        >
          <Link2 class="w-3.5 h-3.5 shrink-0 opacity-60" />
          {{ shortPath }}
          <ExternalLink
            class="w-3 h-3 shrink-0 opacity-0 group-hover:opacity-60 transition-opacity"
          />
        </a>
        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              size="icon"
              variant="ghost"
              class="h-7 w-7 hover:bg-neutral-800 text-neutral-500 hover:text-neutral-200 rounded-lg shrink-0"
            >
              <MoreVertical class="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            class="bg-neutral-900 border-neutral-800 text-neutral-300 rounded-xl"
          >
            <DropdownMenuItem
              class="hover:bg-neutral-800 cursor-pointer"
              @click="$emit('edit', link)"
            >
              <Edit2 class="w-4 h-4 mr-2 text-emerald-400" /> Edit Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              class="hover:bg-neutral-800 cursor-pointer"
              @click="$emit('toggleActive', link)"
            >
              <component :is="link.is_active ? Pause : Play" class="w-4 h-4 mr-2 text-amber-400" />
              {{
                link.is_active ? 'Pause Link' : status === 'burned' ? 'Reactivate' : 'Resume Link'
              }}
            </DropdownMenuItem>
            <DropdownMenuItem
              class="hover:bg-neutral-800 text-rose-400 focus:text-rose-400 cursor-pointer"
              @click="$emit('remove', link)"
            >
              <Trash2 class="w-4 h-4 mr-2" /> Delete Link
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div class="text-xs text-neutral-500 truncate mb-3 pl-0.5" :title="link.original_url">
        → {{ link.original_url }}
      </div>

      <div class="flex flex-wrap items-center gap-1.5 mb-3">
        <span
          v-if="status === 'burned'"
          class="bg-zinc-800 text-zinc-500 border border-zinc-700/40 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Zap class="w-2.5 h-2.5" /> Burned
        </span>
        <span
          v-else-if="status === 'paused'"
          class="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Pause class="w-2.5 h-2.5" /> Paused
        </span>
        <span
          v-else-if="link.is_one_time"
          class="bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Zap class="w-2.5 h-2.5" /> One-Time
        </span>

        <span
          v-if="link.has_password"
          class="bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Lock class="w-2.5 h-2.5" /> Locked
        </span>
        <span
          v-else
          class="bg-neutral-850 text-neutral-500 border border-neutral-800/40 px-2 py-0.5 rounded-full text-[10px] font-medium flex items-center gap-1"
        >
          <Unlock class="w-2.5 h-2.5" /> Public
        </span>
        <span
          v-if="link.og_title"
          class="bg-sky-500/10 text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold"
        >
          OG
        </span>
        <span
          v-if="link.is_ab_test"
          class="bg-teal-500/10 text-teal-400 border border-teal-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <TrendingUp class="w-2.5 h-2.5" /> A/B
        </span>
        <span
          v-if="link.ios_url || link.android_url || link.desktop_url"
          class="bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Smartphone class="w-2.5 h-2.5" /> Device
        </span>
        <span
          v-if="link.domain"
          class="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Globe class="w-2.5 h-2.5" /> Custom domain
        </span>
        <span
          v-if="link.is_geo_targeted"
          class="bg-violet-500/10 text-violet-400 border border-violet-500/20 px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1"
        >
          <Globe class="w-2.5 h-2.5" /> Geo
        </span>
      </div>

      <div v-if="link.tags?.length" class="flex flex-wrap items-center gap-1 mb-2.5">
        <span
          v-for="tag in link.tags"
          :key="tag.id"
          :class="[
            'px-2 py-0.5 rounded-full text-[10px] font-semibold border',
            tagColorClass(tag.color),
          ]"
        >
          {{ tag.name }}
        </span>
      </div>

      <div class="flex items-center gap-2 text-[10px] text-neutral-600 pl-0.5">
        <Calendar class="w-3 h-3" />
        <span>{{ new Date(link.created_at).toLocaleDateString() }}</span>
        <span
          v-if="link.expires_at"
          class="font-medium"
          :class="status === 'expired' ? 'text-rose-400' : 'text-neutral-500'"
        >
          ·
          {{
            status === 'expired'
              ? 'Expired'
              : `Exp ${new Date(link.expires_at).toLocaleDateString()}`
          }}
        </span>
      </div>
    </div>

    <div class="flex items-center justify-between mt-4 pt-3 border-t border-neutral-800/40">
      <div class="flex items-center gap-1">
        <Button
          size="icon"
          variant="ghost"
          class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
          title="Copy link"
          @click="$emit('copy', link)"
        >
          <Check v-if="copied" class="w-3.5 h-3.5 text-emerald-400" />
          <Copy v-else class="w-3.5 h-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
          title="QR Code"
          @click="$emit('qr', link)"
        >
          <QrCode class="w-3.5 h-3.5" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          class="h-8 w-8 hover:bg-neutral-800 text-neutral-500 hover:text-emerald-400 rounded-lg"
          title="Analytics"
          @click="$emit('analytics', link)"
        >
          <BarChart3 class="w-3.5 h-3.5" />
        </Button>
      </div>
      <Button
        size="sm"
        variant="ghost"
        class="h-7 text-xs text-neutral-500 hover:text-emerald-400 hover:bg-neutral-800 rounded-lg px-2.5 gap-1"
        @click="$emit('edit', link)"
      >
        <Edit2 class="w-3 h-3" /> Edit
      </Button>
    </div>
  </div>
</template>
