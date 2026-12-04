<template>
  <ion-page class="demandes-page">
    <ion-header class="demandes-header">
      <ion-toolbar class="top-bar">
        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" class="menu-btn" />
        </ion-buttons>

        <ion-title class="title">Mes demandes</ion-title>
      </ion-toolbar>

      <div class="profile-bar">
        <UserProfileBadge />
      </div>

      <ion-toolbar class="segment-bar">
        <ion-segment v-model="ongletActif" class="custom-segment">
          <ion-segment-button value="enAttente">
            <ion-label>En attente</ion-label>
          </ion-segment-button>
          <ion-segment-button value="acceptees">
            <ion-label>Acceptées</ion-label>
          </ion-segment-button>
          <ion-segment-button value="refusees">
            <ion-label>Refusées</ion-label>
          </ion-segment-button>
        </ion-segment>
      </ion-toolbar>
    </ion-header>

    <ion-content :fullscreen="true" class="demandes-content">
      <div class="bg-blob bg-blob-blue"></div>
      <div class="bg-blob bg-blob-green"></div>

      <div class="content-wrapper">
        <!-- Header de section -->
        <header class="section-head">
          <h1>Mes demandes</h1>
          <p>Suis l'état de tes demandes d'adhésion aux groupes.</p>
        </header>

        <!-- Chargement -->
        <div v-if="chargement" class="etat">
          <ion-spinner name="crescent" />
          <p>Chargement des demandes...</p>
        </div>

        <div v-else>
          <!-- Liste des demandes -->
          <div v-if="demandesFiltrees.length > 0" class="liste-demandes">
            <div
              v-for="demande in demandesFiltrees"
              :key="demande.id"
              class="demande-card"
            >
              <div class="demande-top">
                <div class="demande-avatar">
                  {{ (demande.nomGroupe || 'G').charAt(0).toUpperCase() }}
                </div>
                <div class="demande-meta">
                  <h3 class="demande-name">{{ demande.nomGroupe }}</h3>
                  <p class="demande-date">
                    Envoyée le {{ formatDate(demande.date_envoie) }}
                  </p>
                </div>
              </div>

              <div class="demande-footer">
                <span class="status-label">Statut</span>
                <span
                  class="status-pill"
                  :class="getStatusClass(demande.status)"
                >
                  <span class="dot"></span>
                  {{ demande.status }}
                </span>
              </div>
            </div>
          </div>

          <!-- Empty state -->
          <div v-else class="empty-state">
            <div class="empty-icon">
              <ion-icon :icon="mailOutline" />
            </div>
            <h3>Aucune demande dans cette catégorie</h3>
            <p>Tes demandes apparaîtront ici une fois envoyées.</p>
          </div>
        </div>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
// ===== PARTIE MÉTIER INCHANGÉE =====
import { ref, computed, onMounted } from 'vue';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonMenuButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonSpinner,
  IonIcon
} from '@ionic/vue';

import { mailOutline } from 'ionicons/icons';

import UserProfileBadge from '@/components/UserProfileBadge.vue';
import { auth } from '@/services/firebase';

import { getMesDemandes } from '@/services/demandeAdhesionService';

import {
  StatutDemande,
  type DemandeAdhesion
} from '@/types/firestore';

const demandes = ref<DemandeAdhesion[]>([]);
const chargement = ref(true);
const ongletActif = ref('enAttente');

// Filtrer les demandes selon l'onglet sélectionné
const demandesFiltrees = computed(() => {
  if (ongletActif.value === 'enAttente') {
    return demandes.value.filter(
      d => d.status === StatutDemande.EN_ATTENTE
    );
  }

  if (ongletActif.value === 'acceptees') {
    return demandes.value.filter(
      d => d.status === StatutDemande.ACCEPTEE
    );
  }

  if (ongletActif.value === 'refusees') {
    return demandes.value.filter(
      d => d.status === StatutDemande.REFUSEE
    );
  }

  return [];
});

// Récupérer les demandes de l'utilisateur connecté
async function chargerDemandes() {
  const user = auth.currentUser;

  if (!user) {
    demandes.value = [];
    chargement.value = false;
    return;
  }

  try {
    chargement.value = true;
    demandes.value = await getMesDemandes(user.uid);
  } catch (error) {
    console.error('Erreur lors du chargement des demandes :', error);
  } finally {
    chargement.value = false;
  }
}

// Formater la date Firestore
function formatDate(date: any): string {
  if (!date) {
    return 'Date inconnue';
  }

  const dateFormatee = date.toDate
    ? date.toDate()
    : new Date(date);

  return dateFormatee.toLocaleDateString('fr-FR');
}

// Classe CSS de la pastille de statut (couleur uniquement, pas de logique métier)
function getStatusClass(status: StatutDemande | string): string {
  const s = String(status).toLowerCase();

  if (s === 'acceptee' || s === 'acceptée' || s === 'accepte' || s === 'accepté') {
    return 'status-success';
  }
  if (s === 'refusee' || s === 'refusée' || s === 'refuse' || s === 'refusé') {
    return 'status-danger';
  }
  if (s === 'en_attente' || s === 'en attente' || s === 'enattente') {
    return 'status-warning';
  }
  return 'status-neutral';
}

onMounted(() => {
  chargerDemandes();
});
</script>

<style scoped>
/* ===== Base ===== */
.demandes-page {
  --ion-background-color: #f3f8f9;
}

.demandes-content {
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
.demandes-header {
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
  padding: 6px 14px 4px;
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
  min-height: 36px;
  font-weight: 600;
  font-size: 12.5px;
  text-transform: none;
  letter-spacing: 0;
  margin: 0;
  box-shadow: none;
  --padding-start: 4px;
  --padding-end: 4px;
}
.custom-segment ion-segment-button.segment-button-checked {
  box-shadow: 0 2px 8px rgba(16, 185, 129, 0.15);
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

/* ===== Liste ===== */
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
  transition: transform 0.15s ease;
}
.demande-card:active {
  transform: scale(0.99);
}

.demande-top {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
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
  background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
  box-shadow: 0 4px 12px rgba(16, 185, 129, 0.28);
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

/* ===== Footer statut ===== */
.demande-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-top: 1px dashed #e2ecf2;
  padding-top: 12px;
}

.status-label {
  font-size: 11px;
  font-weight: 600;
  color: #8a9aa8;
  text-transform: uppercase;
  letter-spacing: 0.3px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
  padding: 5px 11px;
  border-radius: 999px;
  text-transform: capitalize;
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
  margin-top: 40px;
  gap: 12px;
  color: #6b7c8c;
  font-size: 13px;
}
.etat ion-spinner {
  color: #10b981;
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
  .custom-segment ion-segment-button {
    font-size: 11.5px;
  }
}
</style>