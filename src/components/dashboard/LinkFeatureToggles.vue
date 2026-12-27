<script setup lang="ts">
import { Calendar, Globe, Lock, Settings, Tags, TrendingUp, Zap } from '@lucide/vue'
import FeatureToggleCard from './FeatureToggleCard.vue'
import type { LinkForm } from '@/lib/links'

const form = defineModel<LinkForm>({ required: true })
</script>

<template>
  <div class="space-y-4 pt-2">
    <label class="text-xs font-semibold text-neutral-400 uppercase tracking-wider block">
      Advanced Features
    </label>
    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
      <FeatureToggleCard
        v-model="form.enablePassword"
        :icon="Lock"
        title="Password Protect"
        description="Restrict access with a secure password"
      />
      <FeatureToggleCard
        v-model="form.enableOg"
        :icon="Globe"
        title="Custom OG Metadata"
        description="Set custom title, description & image previews"
      />
      <FeatureToggleCard
        v-model="form.enableExpiration"
        :icon="Calendar"
        title="Link Expiration"
        description="Auto-disable link access after a set time"
      />
      <FeatureToggleCard
        v-model="form.enableOneTime"
        :icon="Zap"
        title="Burn After Reading"
        description="Self-destruct link immediately after first click"
      />
      <FeatureToggleCard
        v-model="form.isABTest"
        :icon="TrendingUp"
        title="A/B Split Testing"
        description="Randomly distribute traffic to multiple URLs"
      />
      <FeatureToggleCard
        v-model="form.enableDevice"
        :icon="Settings"
        title="Device Routing"
        description="Redirect based on iOS, Android or Desktop"
      />
      <FeatureToggleCard
        v-model="form.enableUtm"
        :icon="Tags"
        title="UTM Campaign Tags"
        description="Append utm_source, medium and campaign to the destination"
      />
      <FeatureToggleCard
        v-model="form.isGeoTargeted"
        :icon="Globe"
        title="Geo-Targeting (IP-based)"
        description="Target dynamic URLs based on visitor's origin country code"
        class="sm:col-span-2"
      />
    </div>
  </div>
</template>
