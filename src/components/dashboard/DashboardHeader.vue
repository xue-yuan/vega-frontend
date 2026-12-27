<script setup lang="ts">
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { FolderTree, Globe2, Link2, LogOut, Settings2, ShieldCheck, User } from '@lucide/vue'

defineProps<{ routeId?: string | null }>()

defineEmits<{
  openProfile: []
  openDomains: []
  openOrganize: []
  openAccount: []
  logout: []
}>()
</script>

<template>
  <header
    class="border-b border-neutral-800/80 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <div
          class="bg-gradient-to-tr from-emerald-500 to-teal-400 p-1.5 rounded-lg text-neutral-950 font-bold shadow-[0_0_15px_rgba(16,185,129,0.2)]"
        >
          <Link2 class="w-5 h-5 stroke-[2.5]" />
        </div>
        <span
          class="text-xl font-bold tracking-tight bg-gradient-to-r from-neutral-50 via-neutral-200 to-neutral-400 bg-clip-text text-transparent"
        >
          Vega Dashboard
        </span>
      </div>

      <div class="flex items-center gap-4">
        <Button
          variant="ghost"
          class="text-neutral-400 hover:text-neutral-50 hover:bg-neutral-900 border border-neutral-800/60 rounded-xl"
          @click="$emit('openProfile')"
        >
          <User class="w-4 h-4 mr-2 text-emerald-400" />
          <span class="hidden sm:inline font-medium">
            {{ routeId ? `@${routeId}` : 'Claim Custom Route ID' }}
          </span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button
              variant="ghost"
              size="icon"
              class="text-neutral-400 hover:text-neutral-50 hover:bg-neutral-900 border border-neutral-800/60 rounded-xl shrink-0"
              title="Settings"
            >
              <Settings2 class="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            class="bg-neutral-900 border-neutral-800 text-neutral-300 rounded-xl"
          >
            <DropdownMenuItem
              class="hover:bg-neutral-800 cursor-pointer"
              @click="$emit('openDomains')"
            >
              <Globe2 class="w-4 h-4 mr-2 text-emerald-400" /> Custom Domains
            </DropdownMenuItem>
            <DropdownMenuItem
              class="hover:bg-neutral-800 cursor-pointer"
              @click="$emit('openOrganize')"
            >
              <FolderTree class="w-4 h-4 mr-2 text-emerald-400" /> Tags &amp; Folders
            </DropdownMenuItem>
            <DropdownMenuItem
              class="hover:bg-neutral-800 cursor-pointer"
              @click="$emit('openAccount')"
            >
              <ShieldCheck class="w-4 h-4 mr-2 text-emerald-400" /> Your Data
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          class="text-neutral-400 hover:text-rose-400 hover:bg-neutral-900 border border-neutral-800/60 rounded-xl shrink-0"
          title="Log out"
          @click="$emit('logout')"
        >
          <LogOut class="w-4 h-4" />
        </Button>
      </div>
    </div>
  </header>
</template>
