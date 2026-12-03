<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" />
        </ion-buttons>

        <ion-title>Demandes reçues</ion-title>
        
                <UserProfileBadge />

      </ion-toolbar>
      
    </ion-header>

    <ion-content class="ion-padding">

      <h2>Gérer les demandes</h2>

      <p>
        Sélectionne un groupe pour consulter les demandes
        d'adhésion reçues.
      </p>

      <!-- Chargement des groupes -->
      <div v-if="chargementGroupes" class="ion-text-center">
        <ion-spinner />
        <p>Chargement des groupes...</p>
      </div>

      <!-- Erreur -->
      <ion-text color="danger" v-if="erreur">
        <p>{{ erreur }}</p>
      </ion-text>

      <!-- Aucun groupe autorisé -->
      <div
        v-if="!chargementGroupes && !erreur && groupes.length === 0"
        class="ion-text-center"
      >
        <p>Tu ne disposes d'aucun groupe à gérer.</p>
      </div>

      <!-- Sélection du groupe -->
      <div v-if="groupes.length > 0">

        <ion-item>
          <ion-label position="stacked">
            Choisir un groupe
          </ion-label>

          <ion-select
            placeholder="Sélectionner un groupe"
            :value="groupeSelectionne"
            @ionChange="changerGroupe($event.detail.value)"
          >
            <ion-select-option
              v-for="groupe in groupes"
              :key="groupe.id"
              :value="groupe.id"
            >
              {{ groupe.nom }}
            </ion-select-option>
          </ion-select>
        </ion-item>

      </div>

      <!-- Chargement des demandes -->
      <div
        v-if="chargementDemandes"
        class="ion-text-center ion-margin-top"
      >
        <ion-spinner />
        <p>Chargement des demandes...</p>
      </div>

      <!-- Liste des demandes -->
      <!-- Liste des demandes -->
<div v-if="!chargementDemandes && groupeSelectionne">

  <h3>Demandes en attente</h3>

  <div v-if="demandes.length === 0" class="ion-text-center">
    <p>Aucune demande en attente pour ce groupe.</p>
  </div>

  <ion-list v-else>

        <ion-item v-for="demande in demandes" :key="demande.id">

      <ion-label>
        <h2>
          Demandeur : {{ demande.nomDemandeur || 'Nom indisponible' }}
        </h2>

        <p>
          Envoyée le : {{ formaterDate(demande.date_envoie) }}
        </p>

        <div class="statut-container">
          <span>Statut :</span>

          <ion-badge :color="couleurStatut(demande.status)">
            {{ demande.status }}
          </ion-badge>
        </div>
      </ion-label>

      <div class="actions">
        <ion-button
          color="success"
          size="small"
          @click="traiterDemande(demande.id, 'accepter')"
        >
          Accepter
        </ion-button>

        <ion-button
          color="danger"
          size="small"
          @click="traiterDemande(demande.id, 'refuser')"
        >
          Refuser
        </ion-button>
      </div>

    </ion-item>

  </ion-list>

</div>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { FirebaseError } from 'firebase/app';
import { ref } from 'vue';
import UserProfileBadge from '@/components/UserProfileBadge.vue';
import {
  accepterDemande,
  refuserDemande
} from '@/services/demandeAdhesionService';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonMenuButton,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonList,
  IonSpinner,
  IonText,
  onIonViewWillEnter
} from '@ionic/vue';

import { auth } from '@/services/firebase';

import { getGroupesGerables } from '@/services/groupeServices';

import {
  getDemandesRecues
} from '@/services/demandeAdhesionService';

import type {
  Groupe,
  DemandeAdhesion
} from '@/types/firestore';


const groupes = ref<Groupe[]>([]);

const demandes = ref<DemandeAdhesion[]>([]);

const groupeSelectionne = ref('');

const chargementGroupes = ref(false);

const chargementDemandes = ref(false);

const erreur = ref('');
async function traiterDemande(
  demandeID: string,
  action: 'accepter' | 'refuser'
) {
  const user = auth.currentUser;

  if (!user) {
    erreur.value = 'Utilisateur non connecté.';
    return;
  }

  const confirmation = window.confirm(
    action === 'accepter'
      ? 'Veux-tu vraiment accepter cette demande ?'
      : 'Veux-tu vraiment refuser cette demande ?'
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

    erreur.value = error instanceof Error
      ? error.message
      : 'Une erreur est survenue pendant le traitement.';

  }
}
function couleurStatut(status: string): string {
  switch (status) {
    case 'EN_ATTENTE':
      return 'warning';

    case 'ACCEPTEE':
      return 'success';

    case 'REFUSEE':
      return 'danger';

    default:
      return 'medium';
  }
}
/**
 * Charger les groupes que l'utilisateur peut gérer.
 */
async function chargerGroupes() {

  const user = auth.currentUser;

  if (!user) {
    erreur.value = 'Utilisateur non connecté.';
    return;
  }

  chargementGroupes.value = true;
  erreur.value = '';

  try {

    groupes.value = await getGroupesGerables(user.uid);

    // Sélectionner automatiquement le premier groupe
    if (groupes.value.length > 0) {
      groupeSelectionne.value = groupes.value[0].id;

      await chargerDemandes(groupeSelectionne.value);
    }

  } catch (error) {

    console.error(error);
    erreur.value = error instanceof FirebaseError &&
      error.code === 'permission-denied'
      ? 'Firestore refuse la lecture des membres du groupe. Vérifie les règles Firestore et déploie firestore.rules.'
      : 'Impossible de récupérer les groupes.';

  } finally {

    chargementGroupes.value = false;

  }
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
    erreur.value = error instanceof FirebaseError &&
      error.code === 'permission-denied'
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

  const dateConvertie = date.toDate
    ? date.toDate()
    : new Date(date);

  return dateConvertie.toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

}


/**
 * Recharger les données à chaque ouverture de la page.
 */
onIonViewWillEnter(() => {
  chargerGroupes();
});

</script>

<style lang="css" scoped>
.actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.statut-container {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
</style>