<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>ITShare</ion-title>

        <ion-buttons slot="end">
          <ion-button @click="logout">
            <ion-icon :icon="logOutOutline" />
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
      

      <ion-toolbar>
        <ion-segment v-model="activeCategory">
          <ion-segment-button value="mes-groupes">
            <ion-label>Mes groupes</ion-label>
          </ion-segment-button>

          <ion-segment-button value="decouvrir">
            <ion-label>Découvrir</ion-label>
          </ion-segment-button>
          
        </ion-segment>

        <ion-buttons slot="start">
          <ion-menu-button menu="main-menu" />
        </ion-buttons>
      </ion-toolbar>
                      <UserProfileBadge />

    </ion-header>

    <ion-content class="ion-padding">

      <ion-spinner v-if="loading" name="crescent" />

      <ion-text color="danger" v-if="errorMsg">
        <p>{{ errorMsg }}</p>
      </ion-text>

      <!-- MES GROUPES -->
      <div v-if="!loading && activeCategory === 'mes-groupes'">

        <h2>Mes groupes</h2>
        <p>Les groupes auxquels tu appartiens.</p>

        <div v-if="mesGroupes.length === 0" class="empty-state">
          <ion-icon :icon="peopleOutline" />
          <h3>Aucun groupe pour le moment</h3>
          <p>Découvre des groupes pour commencer à partager.</p>
        </div>

        <ion-card
          v-for="groupe in mesGroupes"
          :key="groupe.id"
        >
          <ion-card-header>
            <ion-card-title>{{ groupe.nom }}</ion-card-title>
            <ion-card-subtitle>
              {{ groupe.role }}
            </ion-card-subtitle>
          </ion-card-header>

          <ion-card-content>
            <p>{{ groupe.description }}</p>

            <ion-badge
              :color="groupe.PeutEnvoyer ? 'success' : 'medium'"
            >
              {{ groupe.PeutEnvoyer ? 'Envoi autorisé' : 'Envoi interdit' }}
            </ion-badge>

            <ion-button
              @click="$router.push({
                name: 'GroupeDetail',
                params: { groupId: groupe.id }
              })"
            >
              Voir le groupe
            </ion-button>
          </ion-card-content>
        </ion-card>

      </div>

      <!-- DÉCOUVRIR -->
      <div v-if="!loading && activeCategory === 'decouvrir'">

        <h2>Découvrir les groupes</h2>
        <p>Recherche les groupes que tu souhaites rejoindre.</p>

        <ion-searchbar
          v-model="searchGroup"
          placeholder="Rechercher un groupe..."
          :debounce="300"
        />

        <div v-if="groupesFiltres.length === 0" class="empty-state">
          <ion-icon :icon="searchOutline" />
          <h3>Aucun groupe trouvé</h3>
        </div>

        <ion-card
          v-for="groupe in groupesFiltres"
          :key="groupe.id"
        >
          <ion-card-header>
            <ion-card-title>{{ groupe.nom }}</ion-card-title>
          </ion-card-header>

          <ion-card-content>
            <p>{{ groupe.description }}</p>

            <ion-button
              expand="block"
              :disabled="groupeEnCours === groupe.id"
              @click="demanderAdhesion(groupe.id)"
            >
              {{ groupeEnCours === groupe.id ? 'Envoi en cours...' : 'Rejoindre' }}
            </ion-button>
          </ion-card-content>
        </ion-card>

      </div>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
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
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardSubtitle,
  IonCardContent,
  IonButton,
  IonButtons,
  IonIcon,
  IonBadge,
  IonSearchbar,
  IonSpinner,
  IonText,
  alertController
} from '@ionic/vue';
import {
  IonMenuButton
} from '@ionic/vue';
import {
  peopleOutline,
  searchOutline,
  mailOutline,
  logOutOutline
} from 'ionicons/icons';

import { signOut } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '@/services/firebase';
import UserProfileBadge from '@/components/UserProfileBadge.vue';
import { getMesGroupes, getGroupesDecouverte }
  from '@/services/groupeServices';

import {
  getMesDemandes,
  envoyerDemande
} from '@/services/demandeAdhesionService';

import {
  StatutDemande
} from '@/types/firestore';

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
// Envoyer une demande d'adhésion

// Couleur du statut
function getStatusColor(status: StatutDemande) {
  switch (status) {
    case StatutDemande.EN_ATTENTE:
      return 'warning';

    case StatutDemande.ACCEPTEE:
      return 'success';

    case StatutDemande.REFUSEE:
      return 'danger';

    default:
      return 'medium';
  }
}

// Texte du statut
function getStatusLabel(status: StatutDemande) {
  switch (status) {
    case StatutDemande.EN_ATTENTE:
      return 'En attente';

    case StatutDemande.ACCEPTEE:
      return 'Acceptée';

    case StatutDemande.REFUSEE:
      return 'Refusée';

    default:
      return 'Inconnu';
  }
}

// Formater la date Firestore
function formatDate(date: any): string {
  if (!date) return 'Date inconnue';

  return date.toDate().toLocaleDateString('fr-FR');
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
h2 {
  font-size: 22px;
  font-weight: 600;
}

ion-card {
  margin: 12px 0;
  border-radius: 12px;
}

.empty-state {
  text-align: center;
  padding: 45px 15px;
  color: var(--ion-color-medium);
}

.empty-state ion-icon {
  font-size: 55px;
}

ion-spinner {
  display: block;
  margin: 30px auto;
}
</style>