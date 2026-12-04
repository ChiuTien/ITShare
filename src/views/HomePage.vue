<template>
  <ion-page class="home-page">
    <ion-header class="home-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" class="menu-btn" />
        </ion-buttons>

        <ion-title class="brand-title">
          <span class="brand-gradient">ITShare</span>
        </ion-title>

        <ion-buttons slot="end">
          <ion-button class="logout-btn" @click="logout">
            <ion-icon :icon="logOutOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>

      <ion-toolbar class="segment-bar">
        <ion-segment v-model="activeCategory" class="custom-segment">
          <ion-segment-button value="mes-groupes">
            <ion-label>Mes groupes</ion-label>
          </ion-segment-button>

          <ion-segment-button value="decouvrir">
            <ion-label>Découvrir</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>

      <UserProfileBadge />
    </ion-header>

    <ion-content :fullscreen="true" class="home-content">
      <!-- Blobs décoratifs -->
      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <ion-spinner v-if="loading" name="crescent" class="loading-spinner" />

        <ion-text color="danger" v-if="errorMsg">
          <p class="error-box">{{ errorMsg }}</p>
        </ion-text>

        <!-- ===== MES GROUPES ===== -->
        <div v-if="!loading && activeCategory === 'mes-groupes'">
          <header class="section-head">
            <h2>Mes groupes</h2>
            <p class="section-sub">Les groupes auxquels tu appartiens.</p>
            <ion-button class="create-group-btn" @click="ouvrirCreationGroupe">
              Créer un groupe
            </ion-button>
          </header>

          <div v-if="mesGroupes.length === 0" class="empty-state">
            <div class="empty-icon">
              <ion-icon :icon="peopleOutline" />
            </div>
            <h3>Aucun groupe pour le moment</h3>
            <p>Découvre des groupes pour commencer à partager.</p>
          </div>

          <div
            v-for="groupe in mesGroupes"
            :key="groupe.id"
            class="group-card"
          >
            <div class="group-card-top">
              <div class="group-avatar">
                {{ groupe.nom.charAt(0).toUpperCase() }}
              </div>
              <div class="group-meta">
                <h3 class="group-name">{{ groupe.nom }}</h3>
                <span class="group-role">{{ groupe.role }}</span>
              </div>
            </div>

            <p class="group-desc">{{ groupe.description }}</p>

            <div class="group-footer">
              <span
                class="status-pill"
                :class="groupe.PeutEnvoyer ? 'status-on' : 'status-off'"
              >
                <span class="dot"></span>
                {{ groupe.PeutEnvoyer ? 'Envoi autorisé' : 'Envoi interdit' }}
              </span>

              <ion-button
                class="see-btn"
                @click="$router.push({
                  name: 'GroupeDetail',
                  params: { groupId: groupe.id }
                })"
              >
                Voir le groupe
              </ion-button>
            </div>
          </div>
        </div>

        <!-- ===== DÉCOUVRIR ===== -->
        <div v-if="!loading && activeCategory === 'decouvrir'">
          <header class="section-head">
            <h2>Découvrir les groupes</h2>
            <p class="section-sub">Recherche les groupes que tu souhaites rejoindre.</p>
          </header>

          <div class="search-wrapper">
            <ion-icon :icon="searchOutline" class="search-icon" />
            <ion-searchbar
              v-model="searchGroup"
              placeholder="Rechercher un groupe..."
              :debounce="300"
              class="custom-search"
            />
          </div>

          <div v-if="groupesFiltres.length === 0" class="empty-state">
            <div class="empty-icon">
              <ion-icon :icon="searchOutline" />
            </div>
            <h3>Aucun groupe trouvé</h3>
          </div>

          <div
            v-for="groupe in groupesFiltres"
            :key="groupe.id"
            class="group-card"
          >
            <div class="group-card-top">
              <div class="group-avatar avatar-blue">
                {{ groupe.nom.charAt(0).toUpperCase() }}
              </div>
              <div class="group-meta">
                <h3 class="group-name">{{ groupe.nom }}</h3>
              </div>
            </div>

            <p class="group-desc">{{ groupe.description }}</p>

            <ion-button
              expand="block"
              class="join-btn"
              :disabled="groupeEnCours === groupe.id"
              @click="demanderAdhesion(groupe.id)"
            >
              <ion-spinner
                v-if="groupeEnCours === groupe.id"
                name="crescent"
                size="small"
              />
              <span v-else>Rejoindre</span>
            </ion-button>
          </div>
        </div>
      </div>

      <!-- ===== MODAL CRÉATION GROUPE (design uniformisé) ===== -->
      <ion-modal
        :is-open="creationGroupeOuverte"
        @did-dismiss="fermerCreationGroupe"
        class="create-group-modal"
      >
        <ion-content :fullscreen="true" class="modal-content">
          <div class="bg-blob bg-blob-blue"></div>
          <div class="bg-blob bg-blob-green"></div>

          <div class="modal-wrapper">
            <!-- Header custom -->
            <div class="modal-header">
              <button
                type="button"
                class="modal-close"
                :disabled="creationEnCours"
                @click="fermerCreationGroupe"
              >
                <ion-icon :icon="closeOutline" />
              </button>
              <h2 class="modal-title">Créer un groupe</h2>
              <div class="modal-spacer"></div>
            </div>

            <!-- Hero -->
            <div class="modal-hero">
              <div class="hero-icon">
                <ion-icon :icon="peopleOutline" />
              </div>
              <h1>Nouveau groupe</h1>
              <p>Donne un nom et une description pour commencer à partager.</p>
            </div>

            <form @submit.prevent="creerNouveauGroupe" class="modal-form">
              <!-- Nom -->
              <div class="field-group">
                <label class="field-label">Nom du groupe</label>
                <div class="field-input">
                  <ion-icon :icon="peopleOutline" class="field-icon" />
                  <input
                    v-model="nouveauNom"
                    type="text"
                    placeholder="Ex : Équipe Marketing"
                    :maxlength="80"
                    required
                    class="native-input"
                  />
                </div>
              </div>

              <!-- Description -->
              <div class="field-group">
                <label class="field-label">Description</label>
                <div class="field-input field-textarea">
                  <textarea
                    v-model="nouvelleDescription"
                    placeholder="Décris brièvement le but de ce groupe..."
                    :maxlength="500"
                    required
                    class="native-textarea"
                    rows="4"
                  ></textarea>
                </div>
                <span class="field-hint">
                  {{ nouvelleDescription.length }} / 500
                </span>
              </div>

              <!-- Erreur -->
              <div v-if="creationErreur" class="error-box">
                {{ creationErreur }}
              </div>

              <!-- Bouton créer -->
              <ion-button
                type="submit"
                expand="block"
                class="create-group-btn modal-submit"
                :disabled="creationEnCours"
              >
                <ion-spinner v-if="creationEnCours" name="crescent" size="small" />
                <span v-else>
                  <ion-icon :icon="addOutline" slot="start" />
                  Créer le groupe
                </span>
              </ion-button>
            </form>
          </div>
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonButton,
  IonButtons,
  IonIcon,
  IonSearchbar,
  IonSpinner,
  IonText,
  IonMenuButton,
  IonModal,
  alertController
} from '@ionic/vue';
import {
  peopleOutline,
  searchOutline,
  logOutOutline,
  closeOutline,
  addOutline
} from 'ionicons/icons';

import { signOut } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '@/services/firebase';
import UserProfileBadge from '@/components/UserProfileBadge.vue';
import {
  creerGroupe,
  getMesGroupes,
  getGroupesDecouverte
}
  from '@/services/groupeServices';

import {
  getMesDemandes,
  envoyerDemande
} from '@/services/demandeAdhesionService';

import type {
  Groupe,
  DemandeAdhesion
} from '@/types/firestore';

const groupeEnCours = ref<string | null>(null);
const router = useRouter();

const activeCategory = ref('mes-groupes');
const searchGroup = ref('');

const mesGroupes = ref<Groupe[]>([]);
const groupesDecouverte = ref<Groupe[]>([]);
const mesDemandes = ref<DemandeAdhesion[]>([]);

const loading = ref(false);
const errorMsg = ref('');
const creationGroupeOuverte = ref(false);
const creationEnCours = ref(false);
const nouveauNom = ref('');
const nouvelleDescription = ref('');
const creationErreur = ref('');

// Filtrer les groupes selon la recherche
const groupesFiltres = computed(() => {
  const recherche = searchGroup.value.toLowerCase().trim();

  if (!recherche) {
    return groupesDecouverte.value;
  }

  return groupesDecouverte.value.filter(groupe =>
    groupe.nom.toLowerCase().includes(recherche)
  );
});

// Charger les données depuis Firestore
async function chargerDonnees() {
  const user = auth.currentUser;

  if (!user) {
    await router.replace('/login');
    return;
  }

  loading.value = true;
  errorMsg.value = '';
  let etape = 'mes groupes';

  try {
    const uid = user.uid;

    mesGroupes.value = await getMesGroupes(uid);

    etape = 'mes demandes';
    mesDemandes.value = await getMesDemandes(uid);

    etape = 'groupes à découvrir';
    groupesDecouverte.value = await getGroupesDecouverte(uid);

  } catch (error) {
    console.error('Erreur de chargement :', error);
    if (error instanceof FirebaseError) {
      errorMsg.value = error.code === 'permission-denied'
        ? `Accès refusé pour ${etape}. Vérifie les règles Firestore de groups123, members et demande_adhesion.`
        : `Erreur Firestore pendant le chargement de ${etape} (${error.code}).`;
    } else {
      errorMsg.value = `Impossible de charger ${etape}.`;
    }
  } finally {
    loading.value = false;
  }
}

async function demanderAdhesion(groupID: string) {
  const user = auth.currentUser;

  if (!user) {
    const alert = await alertController.create({
      header: 'Connexion nécessaire',
      message: 'Tu dois être connecté pour rejoindre un groupe.',
      buttons: ['OK']
    });

    await alert.present();
    return;
  }

  try {
    groupeEnCours.value = groupID;

    await envoyerDemande(user.uid, groupID);

    const alert = await alertController.create({
      header: 'Demande envoyée',
      message: 'Ta demande a été envoyée avec succès. Tu dois attendre la validation de l’administrateur.',
      buttons: ['OK']
    });

    await alert.present();

    // Actualiser les groupes et les demandes affichés
    await chargerDonnees();

  } catch (error) {
    const alert = await alertController.create({
      header: 'Erreur',
      message: error instanceof Error
        ? error.message
        : 'Une erreur est survenue lors de l’envoi de la demande.',
      buttons: ['OK']
    });

    await alert.present();

  } finally {
    groupeEnCours.value = null;
  }
}

function ouvrirCreationGroupe() {
  nouveauNom.value = '';
  nouvelleDescription.value = '';
  creationErreur.value = '';
  creationGroupeOuverte.value = true;
}

function fermerCreationGroupe() {
  if (!creationEnCours.value) {
    creationGroupeOuverte.value = false;
  }
}

async function creerNouveauGroupe() {
  const user = auth.currentUser;

  if (!user) {
    creationErreur.value = 'Tu dois être connecté pour créer un groupe.';
    return;
  }

  creationEnCours.value = true;
  creationErreur.value = '';

  try {
    await creerGroupe(user.uid, nouveauNom.value, nouvelleDescription.value);
    creationGroupeOuverte.value = false;
    activeCategory.value = 'mes-groupes';
    await chargerDonnees();
  } catch (error) {
    console.error('Erreur lors de la création du groupe :', error);
    creationErreur.value = error instanceof Error
      ? error.message
      : 'Impossible de créer le groupe. Réessaie.';
  } finally {
    creationEnCours.value = false;
  }
}

// Déconnexion
async function logout() {
  await signOut(auth);
  await router.replace('/login');
}

onMounted(() => {
  chargerDonnees();
});
</script>

<style scoped>
/* ===== Base ===== */
.home-page {
  --ion-background-color: #f3f8f9;
}

.home-content {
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
  padding: 20px 16px 40px;
  max-width: 640px;
  margin: 0 auto;
}

/* ===== Header ===== */
.home-header {
  box-shadow: none;
}

.top-bar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 56px;
}

.brand-title {
  font-weight: 800;
  letter-spacing: -0.3px;
  text-align: center;
}

.brand-gradient {
  font-size: 20px;
  color: #ffffff;
}

.menu-btn,
.logout-btn {
  --color: #ffffff;
  --background-hover: rgba(255, 255, 255, 0.15);
  --border-radius: 12px;
  --padding-start: 10px;
  --padding-end: 10px;
}

.segment-bar {
  --background: #ffffff;
  --min-height: auto;
  padding: 8px 12px;
  border-bottom: 1px solid #e6eef3;
}

.custom-segment {
  --background: #f2f7fa;
  border-radius: 14px;
  padding: 4px;
}

.custom-segment ion-segment-button {
  --background-checked: #ffffff;
  --color: #5b6b7a;
  --color-checked: #10b981;
  --indicator-color: transparent;
  --border-radius: 10px;
  min-height: 38px;
  font-weight: 600;
  font-size: 13px;
  text-transform: none;
  letter-spacing: 0;
  margin: 0;
  box-shadow: none;
}
.custom-segment ion-segment-button.segment-button-checked {
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
}

/* ===== Section headers ===== */
.section-head {
  margin: 8px 4px 18px;
}

.section-head h2 {
  font-size: 22px;
  font-weight: 800;
  color: #1f2d3d;
  margin: 0 0 4px;
  letter-spacing: -0.3px;
}

.section-sub {
  margin: 0;
  font-size: 13px;
  color: #6b7c8c;
}

.create-group-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --border-radius: 12px;
  --color: #ffffff;
  margin: 14px 0 0;
  font-weight: 700;
  text-transform: none;
}

/* ===== Cards de groupe ===== */
.group-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 18px;
  margin-bottom: 14px;
  box-shadow:
    0 4px 14px rgba(16, 185, 129, 0.08),
    0 2px 6px rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(226, 236, 242, 0.7);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.group-card:active {
  transform: scale(0.99);
}

.group-card-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.group-avatar {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 18px;
  color: #ffffff;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
}

.group-avatar.avatar-blue {
  background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.3);
}

.group-meta {
  min-width: 0;
  flex: 1;
}

.group-name {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.group-role {
  display: inline-block;
  margin-top: 2px;
  font-size: 12px;
  font-weight: 600;
  color: #3b82f6;
  text-transform: capitalize;
}

.group-desc {
  margin: 0 0 14px;
  font-size: 13.5px;
  line-height: 1.5;
  color: #5b6b7a;
}

.group-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 999px;
}

.status-pill .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.status-on {
  background: #e8faf1;
  color: #0e9f6e;
}
.status-on .dot {
  background: #10b981;
}

.status-off {
  background: #f1f5f9;
  color: #64748b;
}
.status-off .dot {
  background: #94a3b8;
}

.see-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 12px;
  --box-shadow: 0 6px 16px rgba(59, 130, 246, 0.28);
  --color: #ffffff;
  text-transform: none;
  font-weight: 700;
  font-size: 13px;
  height: 38px;
  margin: 0;
}

/* ===== Search ===== */
.search-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #ffffff;
  border-radius: 14px;
  padding: 4px 8px 4px 14px;
  margin-bottom: 18px;
  border: 1.5px solid #e2ecf2;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.search-wrapper:focus-within {
  border-color: #10b981;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.1);
}

.search-icon {
  font-size: 18px;
  color: #3b82f6;
  flex-shrink: 0;
}

.custom-search {
  --background: transparent;
  --box-shadow: none;
  --placeholder-color: #9aa9b6;
  --color: #1f2d3d;
  --icon-color: transparent;
  padding: 0;
  margin: 0;
}

/* ===== Bouton Rejoindre ===== */
.join-btn {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #2563eb 100%);
  --border-radius: 12px;
  --box-shadow: 0 6px 16px rgba(59, 130, 246, 0.28);
  --color: #ffffff;
  height: 44px;
  font-weight: 700;
  font-size: 14px;
  text-transform: none;
  margin: 0;
}

/* ===== Empty state ===== */
.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: #6b7c8c;
}

.empty-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 14px;
  border-radius: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #e6f7f1 0%, #eef6ff 100%);
  color: #3b82f6;
  font-size: 32px;
}

.empty-state h3 {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 700;
  color: #1f2d3d;
}

.empty-state p {
  margin: 0;
  font-size: 13px;
}

/* ===== Errors / loading ===== */
.error-box {
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  color: #b91c1c;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  margin: 0 0 16px;
}

.loading-spinner {
  display: block;
  margin: 40px auto;
  color: #10b981;
}

/* ======================================== */
/* ===== MODAL CRÉATION GROUPE ===== */
/* ======================================== */
.create-group-modal {
  --border-radius: 24px;
  --width: 92%;
  --max-width: 520px;
  --height: auto;
  --max-height: 90vh;
  --box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
}

.modal-content {
  --background: linear-gradient(180deg, #e6f7f1 0%, #eef6ff 100%);
  position: relative;
  overflow: hidden;
}

.modal-wrapper {
  position: relative;
  z-index: 1;
  padding: 16px 20px 24px;
}

/* Header custom avec bouton fermer */
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  color: #1f2d3d;
  letter-spacing: -0.2px;
  flex: 1;
  text-align: center;
}

.modal-close {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  color: #5b6b7a;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.08);
  transition: background 0.15s ease, transform 0.1s ease;
}
.modal-close:hover {
  background: #ffffff;
}
.modal-close:active {
  transform: scale(0.94);
}
.modal-close:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.modal-spacer {
  width: 36px;
  flex-shrink: 0;
}

/* Hero du modal */
.modal-hero {
  text-align: center;
  margin-bottom: 22px;
}

.hero-icon {
  width: 60px;
  height: 60px;
  margin: 0 auto 12px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 10px 25px rgba(59, 130, 246, 0.35);
}

.modal-hero h1 {
  margin: 0 0 4px;
  font-size: 20px;
  font-weight: 800;
  color: #1f2d3d;
  letter-spacing: -0.3px;
}

.modal-hero p {
  margin: 0;
  font-size: 13px;
  color: #5b6b7a;
  line-height: 1.45;
}

/* Formulaire */
.modal-form {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-group {
  margin-bottom: 16px;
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
  display: flex;
  align-items: center;
  gap: 10px;
  background: #ffffff;
  border: 1.5px solid #e2ecf2;
  border-radius: 14px;
  padding: 0 14px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.field-input:focus-within {
  border-color: #10b981;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.12);
}

.field-textarea {
  align-items: flex-start;
  padding: 4px 14px;
}

.field-icon {
  font-size: 18px;
  color: #3b82f6;
  flex-shrink: 0;
}

.native-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  font-size: 15px;
  color: #1f2d3d;
  padding: 14px 0;
  min-width: 0;
  font-family: inherit;
}
.native-input::placeholder {
  color: #9aa9b6;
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
  min-height: 88px;
}
.native-textarea::placeholder {
  color: #9aa9b6;
}

.field-hint {
  display: block;
  text-align: right;
  font-size: 11px;
  color: #9aa9b6;
  margin-top: 4px;
  padding-right: 4px;
}

/* Bouton submit du modal */
.modal-submit {
  margin-top: 6px;
  height: 50px;
  --box-shadow: 0 8px 22px rgba(59, 130, 246, 0.32);
  font-size: 15px;
}
.modal-submit::part(native) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .content-wrapper {
    padding: 14px 12px 30px;
  }
  .section-head h2 {
    font-size: 19px;
  }
  .group-card {
    padding: 14px;
    border-radius: 16px;
  }
  .group-avatar {
    width: 40px;
    height: 40px;
    font-size: 16px;
    border-radius: 12px;
  }

  .create-group-modal {
    --width: 94%;
    --border-radius: 20px;
  }
  .modal-wrapper {
    padding: 14px 16px 20px;
  }
  .hero-icon {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    font-size: 24px;
  }
  .modal-hero h1 {
    font-size: 18px;
  }
}
</style>