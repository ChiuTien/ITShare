<template>
  <ion-refresher slot="fixed" @ionRefresh="actualiser">
    <ion-refresher-content
      pulling-text="Tirer pour actualiser"
      refreshing-spinner="crescent"
      refreshing-text="Actualisation..."
    />
  </ion-refresher>
</template>

<script setup lang="ts">
import { IonRefresher, IonRefresherContent } from '@ionic/vue';

const props = defineProps<{
  onRefresh: () => void | Promise<void>;
}>();

async function actualiser(event: CustomEvent) {
  try {
    await props.onRefresh();
  } finally {
    await (event.target as HTMLIonRefresherElement).complete();
  }
}
</script>
