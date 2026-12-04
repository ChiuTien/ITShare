<template>
  <ion-page class="demandes-recues-page">
    <ion-header class="demandes-recues-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" class="menu-btn" />
        </ion-buttons>

        <ion-title class="title">Demandes reçues</ion-title>
      </ion-toolbar>

      <div class="profile-bar">
        <UserProfileBadge />
      </div>
    </ion-header>

    <ion-content :fullscreen="true" class="demandes-recues-content">
      <PageRefresher :on-refresh="actualiserDonnees" />

      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <!-- Header section -->
        <header class="section-head">
          <h1>Gérer les demandes</h1>
          <p>Sélectionne un groupe pour consulter les demandes d'adhésion reçues.</p>
        </header>

        <!-- Chargement groupes -->
        <div v-if="chargementGroupes" class="etat">
          <ion-spinner name="crescent" />
          <p>Chargement des groupes...</p>
        </div>

        <!-- Erreur -->
        <div v-if="erreur" class="error-box">
          {{ erreur }}
        </div>

        <!-- Aucun groupe -->
        <div v-if="!chargementGroupes && !erreur && groupes.length === 0" class="empty-state">
          <div class="empty-icon">
            <ion-icon :icon="peopleOutline" />
          </div>
          <h3>Aucun groupe à gérer</h3>
          <p>Tu ne disposes d'aucun groupe à gérer.</p>
        </div>

        <!-- Sélection groupe -->
        <div v-if="groupes.length > 0" class="field-group">
          <label class="field-label">Groupe</label>
          <div class="field-input">
            <ion-icon :icon="peopleOutline" class="field-icon" />
            <ion-select
              placeholder="Sélectionner un groupe"
              :value="groupeSelectionne"
              interface="popover"
              class="native-select"
              @ionChange="changerGroupe($event.detail.value)"
            >
              <ion-select-option v-for="groupe in groupes" :key="groupe.id" :value="groupe.id">
                {{ groupe.nom }}
              </ion-select-option>
            </ion-select>
          </div>
        </div>

        <!-- Chargement demandes -->
        <div v-if="chargementDemandes" class="etat">
          <ion-spinner name="crescent" />
          <p>Chargement des demandes...</p>
        </div>

        <!-- Liste des demandes -->
        <div v-if="!chargementDemandes && groupeSelectionne">
          <div class="section-head section-head-inline">
            <h2>Demandes en attente</h2>
            <span class="count-pill">{{ demandes.length }}</span>
          </div>

          <div v-if="demandes.length === 0" class="empty-state">
            <div class="empty-icon">
              <ion-icon :icon="mailOutline" />
            </div>
            <h3>Aucune demande en attente</h3>
            <p>Aucune demande en attente pour ce groupe.</p>
          </div>

          <div v-else class="liste-demandes">
            <div v-for="demande in demandes" :key="demande.id" class="demande-card">
              <div class="demande-top">
                <div class="demande-avatar">
                  {{ (demande.nomDemandeur || 'D').charAt(0).toUpperCase() }}
                </div>
                <div class="demande-meta">
                  <h3 class="demande-name">
                    {{ demande.nomDemandeur || 'Nom indisponible' }}
                  </h3>
                  <p class="demande-date">Envoyée le {{ formaterDate(demande.date_envoie) }}</p>
                </div>
                <span class="status-pill" :class="getStatusClass(demande.status)">
                  <span class="dot"></span>
                  {{ demande.status }}
                </span>
              </div>

              <div class="demande-actions">
                <ion-button class="action-btn accept-btn" @click="traiterDemande(demande.id, 'accepter')">
                  <ion-icon :icon="checkmarkOutline" slot="start" />
                  Accepter
                </ion-button>

                <ion-button class="action-btn refuse-btn" @click="traiterDemande(demande.id, 'refuser')">
                  <ion-icon :icon="closeOutline" slot="start" />
                  Refuser
                </ion-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { FirebaseError } from 'firebase/app';
import { ref } from 'vue';
import UserProfileBadge from '@/components/UserProfileBadge.vue';
import PageRefresher from '@/components/PageRefresher.vue';
import { accepterDemande, refuserDemande } from '@/services/demandeAdhesionService';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonMenuButton,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonButton,
  IonIcon,
  onIonViewWillEnter,
} from '@ionic/vue';

import { peopleOutline, mailOutline, checkmarkOutline, closeOutline } from 'ionicons/icons';

import { auth } from '@/services/firebase';
import { getGroupesGerables } from '@/services/groupeServices';
import { getDemandesRecues } from '@/services/demandeAdhesionService';

import type { Groupe, DemandeAdhesion } from '@/types/firestore';

const groupes = ref<Groupe[]>([]);
const demandes = ref<DemandeAdhesion[]>([]);
const groupeSelectionne = ref('');
const chargementGroupes = ref(false);
const chargementDemandes = ref(false);
const erreur = ref('');

async function traiterDemande(demandeID: string, action: 'accepter' | 'refuser') {
  const user = auth.currentUser;

  if (!user) {
    erreur.value = 'Utilisateur non connecté.';
    return;
  }

  const confirmation = window.confirm(
    action === 'accepter' ? 'Veux-tu vraiment accepter cette demande ?' : 'Veux-tu vraiment refuser cette demande ?',
  );

  if (!confirmation) return;

  try {
    if (action === 'accepter') {
      await accepterDemande(demandeID, user.uid);
      window.alert('Demande acceptée ! Le membre a été ajouté au groupe.');
    } else {
      await refuserDemande(demandeID, user.uid);
      window.alert('Demande refusée.');
    }

    // Actualiser la liste
    await chargerDemandes(groupeSelectionne.value);
  } catch (error) {
    console.error('Erreur traitement demande :', error);
    erreur.value = error instanceof Error ? error.message : 'Une erreur est survenue pendant le traitement.';
  }
}

// function couleurStatut(status: string): string {
//   switch (status) {
//     case 'EN_ATTENTE':
//       return 'warning';

//     case 'ACCEPTEE':
//       return 'success';

//     case 'REFUSEE':
//       return 'danger';

//     default:
//       return 'medium';
//   }
// }

// Mapping purement cosmétique pour les classes CSS de la pastille
function getStatusClass(status: string): string {
  switch (status) {
    case 'EN_ATTENTE':
      return 'status-warning';
    case 'ACCEPTEE':
      return 'status-success';
    case 'REFUSEE':
      return 'status-danger';
    default:
      return 'status-neutral';
  }
}

/**
 * Charger les groupes que l'utilisateur peut gérer.
 */
async function chargerGroupes(conserverSelection = false) {
  const user = auth.currentUser;

  if (!user) {
    erreur.value = 'Utilisateur non connecté.';
    return;
  }

  chargementGroupes.value = true;
  erreur.value = '';
  const groupePrecedemmentSelectionne = groupeSelectionne.value;

  try {
    groupes.value = await getGroupesGerables(user.uid);

    const groupeSelectionneExiste = groupes.value.some((groupe) => groupe.id === groupePrecedemmentSelectionne);
    groupeSelectionne.value =
      conserverSelection && groupeSelectionneExiste ? groupePrecedemmentSelectionne : groupes.value[0]?.id || '';

    if (groupeSelectionne.value) {
      await chargerDemandes(groupeSelectionne.value);
    } else {
      demandes.value = [];
    }
  } catch (error) {
    console.error(error);
    erreur.value =
      error instanceof FirebaseError && error.code === 'permission-denied'
        ? 'Firestore refuse la lecture des membres du groupe. Vérifie les règles Firestore et déploie firestore.rules.'
        : 'Impossible de récupérer les groupes.';
  } finally {
    chargementGroupes.value = false;
  }
}

async function actualiserDonnees() {
  await chargerGroupes(true);
}

/**
 * Charger les demandes d'un groupe.
 */
async function chargerDemandes(groupID: string) {
  if (!groupID) return;

  chargementDemandes.value = true;
  erreur.value = '';

  try {
    demandes.value = await getDemandesRecues(groupID);
  } catch (error) {
    console.error(error);
    demandes.value = [];
    erreur.value =
      error instanceof FirebaseError && error.code === 'permission-denied'
        ? 'Firestore refuse la lecture des demandes. Le gestionnaire doit être autorisé à lire les demandes de son groupe dans les règles Firestore.'
        : 'Impossible de récupérer les demandes.';
  } finally {
    chargementDemandes.value = false;
  }
}

/**
 * Changer le groupe sélectionné.
 */
async function changerGroupe(groupID: string) {
  groupeSelectionne.value = groupID;
  await chargerDemandes(groupID);
}

/**
 * Formater la date Firestore.
 */
function formaterDate(date: any): string {
  if (!date) return 'Date indisponible';

  const dateConvertie = date.toDate ? date.toDate() : new Date(date);

  return dateConvertie.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Recharger les données à chaque ouverture de la page.
 */
onIonViewWillEnter(() => {
  chargerGroupes();
});
</script>

<style scoped>
/* ===== Base ===== */
.demandes-recues-page {
  --ion-background-color: #f3f8f9;
}

.demandes-recues-content {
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
.demandes-recues-header {
  box-shadow: none;
}

.top-bar {
  --background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  --color: #ffffff;
  --min-height: 56px;
}

.title {
  font-weight: 800;
  letter-spacing: -0.3px;
  font-size: 18px;
  color: #ffffff;
  text-align: center;
}

.menu-btn {
  --color: #ffffff;
  --background-hover: rgba(255, 255, 255, 0.15);
  --border-radius: 12px;
  --padding-start: 10px;
  --padding-end: 10px;
}

.profile-bar {
  background: #ffffff;
  padding: 6px 14px 10px;
  border-bottom: 1px solid #e6eef3;
}

/* ===== Section head ===== */
.section-head {
  margin: 8px 4px 18px;
}

.section-head h1 {
  font-size: 22px;
  font-weight: 800;
  color: #1f2d3d;
  margin: 0 0 4px;
  letter-spacing: -0.3px;
}

.section-head p {
  margin: 0;
  font-size: 13px;
  color: #6b7c8c;
}

.section-head-inline {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.section-head-inline h2 {
  font-size: 17px;
  font-weight: 800;
  color: #1f2d3d;
  margin: 0;
  letter-spacing: -0.2px;
}

.count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 9px;
  border-radius: 999px;
  background: #e8faf1;
  color: #0e9f6e;
  font-size: 12px;
  font-weight: 700;
}

/* ===== Champ select ===== */
.field-group {
  margin-bottom: 20px;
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
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}
.field-input:focus-within {
  border-color: #10b981;
  box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.12);
}

.field-icon {
  font-size: 18px;
  color: #3b82f6;
  flex-shrink: 0;
}

.native-select {
  flex: 1;
  min-width: 0;
  --padding-start: 0;
  --padding-end: 0;
  --padding-top: 12px;
  --padding-bottom: 12px;
  color: #1f2d3d;
  font-size: 14.5px;
}

/* ===== Liste demandes ===== */
.liste-demandes {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.demande-card {
  background: #ffffff;
  border-radius: 18px;
  padding: 16px;
  box-shadow:
    0 4px 14px rgba(16, 185, 129, 0.07),
    0 2px 6px rgba(59, 130, 246, 0.05);
  border: 1px solid rgba(226, 236, 242, 0.7);
}

.demande-top {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.demande-avatar {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 17px;
  color: #fff;
  background: linear-gradient(135deg, #3b82f6 0%, #06b6d4 100%);
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.28);
}

.demande-meta {
  flex: 1;
  min-width: 0;
}

.demande-name {
  margin: 0;
  font-size: 15.5px;
  font-weight: 700;
  color: #1f2d3d;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.demande-date {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: #6b7c8c;
}

/* ===== Pastille statut ===== */
.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 999px;
  text-transform: capitalize;
  flex-shrink: 0;
}

.status-pill .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.status-success {
  background: #e8faf1;
  color: #0e9f6e;
}
.status-success .dot {
  background: #10b981;
}

.status-warning {
  background: #fff7e6;
  color: #b45309;
}
.status-warning .dot {
  background: #f59e0b;
}

.status-danger {
  background: #fef2f2;
  color: #b91c1c;
}
.status-danger .dot {
  background: #ef4444;
}

.status-neutral {
  background: #f1f5f9;
  color: #64748b;
}
.status-neutral .dot {
  background: #94a3b8;
}

/* ===== Actions ===== */
.demande-actions {
  display: flex;
  gap: 10px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed #e2ecf2;
}

.action-btn {
  flex: 1;
  height: 42px;
  margin: 0;
  font-weight: 700;
  font-size: 13.5px;
  text-transform: none;
  --border-radius: 12px;
}

.accept-btn {
  --background: linear-gradient(135deg, #10b981 0%, #22c55e 100%);
  --background-hover: linear-gradient(135deg, #0ea472 0%, #16a34a 100%);
  --background-activated: linear-gradient(135deg, #0ea472 0%, #16a34a 100%);
  --color: #ffffff;
  --box-shadow: 0 6px 16px rgba(16, 185, 129, 0.3);
}

.refuse-btn {
  --background: #ffffff;
  --background-hover: #fef2f2;
  --background-activated: #fef2f2;
  --color: #ef4444;
  --box-shadow: none;
  --border-color: #fecaca;
  --border-width: 1.5px;
  --border-style: solid;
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

/* ===== Loading ===== */
.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 30px 0;
  gap: 12px;
  color: #6b7c8c;
  font-size: 13px;
}
.etat ion-spinner {
  color: #10b981;
}

/* ===== Error ===== */
.error-box {
  background: #fef2f2;
  border-left: 3px solid #ef4444;
  color: #b91c1c;
  padding: 10px 12px;
  border-radius: 10px;
  font-size: 13px;
  margin: 0 0 16px;
}

/* ===== Mobile ===== */
@media (max-width: 380px) {
  .content-wrapper {
    padding: 14px 12px 30px;
  }
  .section-head h1 {
    font-size: 19px;
  }
  .demande-card {
    padding: 14px;
    border-radius: 16px;
  }
  .demande-avatar {
    width: 40px;
    height: 40px;
    font-size: 16px;
    border-radius: 12px;
  }
  .action-btn {
    font-size: 12.5px;
    height: 40px;
  }
}
</style>
