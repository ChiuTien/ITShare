<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/groupe/${groupId}`" />
        </ion-buttons>
        <ion-title>Envoyer un fichier</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h2>Partager un fichier</h2>
      <p>Sélectionne un fichier et ajoute une description.</p>

      <ion-item>
        <ion-label position="stacked">Description</ion-label>
        <ion-textarea
          v-model="description"
          placeholder="Décris brièvement ton fichier..."
          :auto-grow="true"
        />
      </ion-item>

      <div class="selection-fichier">
        <label for="fichier">Choisir un fichier</label>

        <input
          id="fichier"
          type="file"
          @change="selectionnerFichier"
        />

        <p v-if="fichierSelectionne">
          Fichier sélectionné : {{ fichierSelectionne.name }}
        </p>
      </div>

      <ion-text color="danger" v-if="erreur">
        <p>{{ erreur }}</p>
      </ion-text>

      <ion-button
        expand="block"
        class="bouton-envoi"
        :disabled="!fichierSelectionne || envoiEnCours"
        @click="envoyer"
      >
        <ion-spinner v-if="envoiEnCours" name="crescent" />
        <span v-else>Envoyer le fichier</span>
      </ion-button>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonItem,
  IonLabel,
  IonTextarea,
  IonButton,
  IonSpinner,
  IonText
} from '@ionic/vue';

import { partagerFichier } from '@/services/partageFichierService';

const route = useRoute();
const router = useRouter();

const groupId = String(route.params.groupId);

const fichierSelectionne = ref<File | null>(null);
const description = ref('');
const envoiEnCours = ref(false);
const erreur = ref('');

function selectionnerFichier(event: Event) {
  const input = event.target as HTMLInputElement;

  fichierSelectionne.value = input.files?.[0] || null;
  erreur.value = '';
}

async function envoyer() {
  if (!fichierSelectionne.value) {
    erreur.value = 'Veuillez sélectionner un fichier.';
    return;
  }

  envoiEnCours.value = true;
  erreur.value = '';

  try {
    await partagerFichier(
      groupId,
      fichierSelectionne.value,
      description.value
    );

    // Retourner à la page du groupe
    await router.replace(`/groupe/${groupId}`);

  } catch (e: any) {
    console.error('Erreur lors du partage :', e);
    erreur.value = e.message || 'Impossible d’envoyer le fichier.';
  } finally {
    envoiEnCours.value = false;
  }
}
</script>

<style scoped>
h2 {
  font-size: 22px;
  font-weight: 600;
}

.selection-fichier {
  margin-top: 25px;
  padding: 16px;
  border: 1px dashed var(--ion-color-medium);
  border-radius: 12px;
}

.selection-fichier label {
  display: block;
  margin-bottom: 15px;
  font-weight: 600;
}

.selection-fichier input {
  width: 100%;
}

.bouton-envoi {
  margin-top: 25px;
}
</style>