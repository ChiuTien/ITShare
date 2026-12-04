<template>
  <ion-page class="upload-page">
    <ion-header class="upload-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-back-button :default-href="`/groupe/${groupId}`" class="back-btn" />
        </ion-buttons>
        <ion-title class="title">Envoyer un fichier</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="upload-content">
      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <!-- Hero -->
        <header class="hero">
          <div class="hero-icon">
            <ion-icon :icon="cloudUploadOutline" />
          </div>
          <h1>Partager un fichier</h1>
          <p>Sélectionne un fichier et ajoute une description.</p>
        </header>

        <!-- Description -->
        <div class="field-group">
          <label class="field-label">Description</label>
          <div class="field-input">
            <textarea
              v-model="description"
              placeholder="Décris brièvement ton fichier..."
              class="native-textarea"
              rows="3"
            ></textarea>
          </div>
        </div>

        <!-- Sélection fichier -->
        <div class="field-group">
          <label class="field-label">Fichier</label>

          <label for="fichier" class="file-drop" :class="{ 'has-file': fichierSelectionne }">
            <div class="drop-icon">
              <ion-icon :icon="fichierSelectionne ? documentOutline : cloudUploadOutline" />
            </div>

            <div class="drop-text">
              <strong v-if="!fichierSelectionne">Choisir un fichier</strong>
              <strong v-else>{{ fichierSelectionne.name }}</strong>
              <span v-if="!fichierSelectionne">Appuie pour parcourir tes fichiers</span>
              <span v-else>Appuie pour changer de fichier</span>
            </div>

            <input
              id="fichier"
              type="file"
              class="file-input"
              @change="selectionnerFichier"
            />
          </label>
        </div>

        <!-- Erreur -->
        <div v-if="erreur" class="error-box">
          {{ erreur }}
        </div>

        <!-- Bouton envoi -->
        <ion-button
          expand="block"
          class="submit-btn"
          :disabled="!fichierSelectionne || envoiEnCours"
          @click="envoyer"
        >
          <ion-spinner v-if="envoiEnCours" name="crescent" size="small" />
          <span v-else>
            <ion-icon :icon="cloudUploadOutline" slot="start" />
            Envoyer le fichier
          </span>
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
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
  IonButton,
  IonSpinner,
  IonIcon
} from '@ionic/vue';

import {
  cloudUploadOutline,
  documentOutline
} from 'ionicons/icons';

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
/* ===== Base ===== */
.upload-page {
  --ion-background-color: #f3f8f9;
}

.upload-content {
  --background: linear-gradient(180deg, #e6f7f1 0%, #eef6ff 100%);
  position: relative;
  overflow: hidden;
}

.bg-blob {
  position: fixed;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.35;
  z-index: 0;
  pointer-events: none;
}
.bg-blob-blue {
  top: -100px;
  right: -100px;
  width: 280px;
  height: 280px;
  background: radial-gradient(circle, #3b82f6 0%, #60a5fa 100%);
}
.bg-blob-green {
  bottom: -120px;
  left: -120px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, #10b981 0%, #34d399 100%);
}

.content-wrapper {
  position: relative;
  z-index: 1;
  padding: 24px 18px 40px;
  max-width: 520px;
  margin: 0 auto;
}

/* ===== Header ===== */
.top-bar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 56px;
}

.title {
  font-weight: 700;
  font-size: 17px;
  letter-spacing: -0.2px;
  color: #ffffff;
}

.back-btn {
  --color: #ffffff;
}

/* ===== Hero ===== */
.hero {
  text-align: center;
  margin-bottom: 26px;
}

.hero-icon {
  width: 66px;
  height: 66px;
  margin: 0 auto 14px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 32px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.35);
}

.hero h1 {
  margin: 0 0 6px;
  font-size: 21px;
  font-weight: 800;
  color: #1f2d3d;
  letter-spacing: -0.3px;
}

.hero p {
  margin: 0;
  font-size: 13.5px;
  color: #5b6b7a;
}

/* ===== Champs ===== */
.field-group {
  margin-bottom: 18px;
}

.field-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #4a5b6c;
  margin-bottom: 6px;
  padding-left: 4px;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.field-input {
  background: #ffffff;
  border: 1.5px solid #e2ecf2;
  border-radius: 14px;
  padding: 4px 14px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.field-input:focus-within {
  border-color: #10b981;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.12);
}

.native-textarea {
  width: 100%;
  border: none;
  outline: none;
  background: transparent;
  font-size: 14.5px;
  color: #1f2d3d;
  padding: 12px 0;
  resize: vertical;
  font-family: inherit;
  line-height: 1.5;
  min-height: 72px;
}
.native-textarea::placeholder {
  color: #9aa9b6;
}

/* ===== Drop zone ===== */
.file-drop {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  background: #ffffff;
  border: 2px dashed #c7dae7;
  border-radius: 16px;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.file-drop:hover,
.file-drop:active {
  border-color: #10b981;
  background: #f7fdfa;
}
.file-drop.has-file {
  border-style: solid;
  border-color: #10b981;
  background: linear-gradient(135deg, #e8faf1 0%, #eef6ff 100%);
}

.drop-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 24px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.28);
}

.file-drop.has-file .drop-icon {
  background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.28);
}

.drop-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.drop-text strong {
  font-size: 14px;
  font-weight: 700;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.drop-text span {
  font-size: 12px;
  color: #6b7c8c;
}

.file-input {
  display: none;
}

/* ===== Bouton envoi ===== */
.submit-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 14px;
  --box-shadow: 0 8px 22px rgba(59, 130, 246, 0.32);
  --color: #ffffff;
  height: 50px;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.2px;
  text-transform: none;
  margin-top: 4px;
}
.submit-btn::part(native) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

/* ===== Error ===== */
.error-box {
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  color: #b91c1c;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  margin: 0 0 14px;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .content-wrapper {
    padding: 18px 14px 30px;
  }
  .hero-icon {
    width: 58px;
    height: 58px;
    border-radius: 17px;
    font-size: 28px;
  }
  .hero h1 {
    font-size: 19px;
  }
  .file-drop {
    padding: 14px;
    gap: 12px;
  }
  .drop-icon {
    width: 42px;
    height: 42px;
    font-size: 22px;
    border-radius: 12px;
  }
}
</style>