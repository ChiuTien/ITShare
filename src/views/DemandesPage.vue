<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" />
        </ion-buttons>

        <ion-title>Mes demandes</ion-title>
                <UserProfileBadge />

      </ion-toolbar>

    </ion-header>

    <ion-content class="ion-padding">

      <ion-segment v-model="ongletActif">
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

      <div v-if="chargement" class="ion-text-center ion-padding">
        <ion-spinner />
        <p>Chargement des demandes...</p>
      </div>

      <div v-else>

        <ion-list v-if="demandesFiltrees.length > 0">
          <ion-item
            v-for="demande in demandesFiltrees"
            :key="demande.id"
          >
            <ion-label>
              <h2>{{ demande.nomGroupe }}</h2>

              <p>
                Envoyée le : {{ formatDate(demande.date_envoie) }}
              </p>

              <p>
                Statut :
                <strong>{{ demande.status }}</strong>
              </p>
            </ion-label>
          </ion-item>
        </ion-list>

        <div v-else class="ion-text-center ion-padding">
          <p>Aucune demande dans cette catégorie.</p>
        </div>

      </div>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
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
  IonList,
  IonItem,
  IonSpinner
} from '@ionic/vue';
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

onMounted(() => {
  chargerDemandes();
});
</script>