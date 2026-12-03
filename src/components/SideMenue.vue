<template>
  <ion-menu
    v-if="isAuthenticated"
    content-id="main-content"
    menu-id="main-menu"
    side="start"
    type="overlay"
  >
    <ion-header>
      <ion-toolbar>
        <ion-title>ITShare</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content>
      <ion-list>

        <!-- Section Groupes -->
        <ion-item lines="none">
          <ion-label>
            <strong>GROUPES</strong>
          </ion-label>
        </ion-item>

        <!-- Section Groupes -->
        <ion-menu-toggle :auto-hide="true">
          <ion-item button router-link="/home">
            <ion-icon :icon="peopleOutline" slot="start" />
            <ion-label>Mes groupes</ion-label>
          </ion-item>
        </ion-menu-toggle>

        <!-- Section Demandes -->
        <ion-item lines="none">
          <ion-label>
            <strong>DEMANDES</strong>
          </ion-label>
        </ion-item>

        <ion-menu-toggle :auto-hide="true">
          <ion-item button router-link="/demandes">
            <ion-icon :icon="mailOutline" slot="start" />
            <ion-label>Mes demandes</ion-label>
          </ion-item>
        </ion-menu-toggle>
        <ion-menu-toggle :auto-hide="true">
            <ion-item button router-link="/demandes-recues">
                <ion-icon :icon="peopleOutline" slot="start" />
                <ion-label>Demandes reçues</ion-label>
            </ion-item>
        </ion-menu-toggle>

      </ion-list>
    </ion-content>
  </ion-menu>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { onAuthStateChanged } from 'firebase/auth';

import {
  IonMenu,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonIcon,
  IonLabel,
  IonMenuToggle
} from '@ionic/vue';

import { peopleOutline, mailOutline } from 'ionicons/icons';
import { auth } from '@/services/firebase';

const isAuthenticated = ref(false);

onAuthStateChanged(auth, (user) => {
  isAuthenticated.value = !!user;
});
</script>