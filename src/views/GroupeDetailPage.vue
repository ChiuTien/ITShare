<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/home" />
        </ion-buttons>
        <ion-title>{{ nomGroupe || 'Mon groupe' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <h2>{{ nomGroupe || 'Consultation du groupe' }}</h2>
      <p>Consulte les membres et les fichiers partagés dans ce groupe.</p>

      <!-- Navigation entre les deux sections -->
      <ion-segment v-model="sectionActive">
        <ion-segment-button value="membres">
          <ion-label>Membres</ion-label>
        </ion-segment-button>

        <ion-segment-button value="fichiers">
          <ion-label>Fichiers</ion-label>
        </ion-segment-button>
      </ion-segment>

      <!-- Chargement -->
      <div v-if="chargement" class="etat">
        <ion-spinner name="crescent" />
        <p>Chargement des informations...</p>
      </div>

      <div v-else>
        <!-- SECTION MEMBRES -->
        <section v-if="sectionActive === 'membres'">
          <h3>Liste des membres ({{ membres.length }})</h3>

          <ion-card v-for="membre in membres" :key="membre.uid">
            <ion-card-content>
              <div class="ligne-membre">
                <div>
                  <h2>{{ membre.nom }}</h2>
                  <p>{{ membre.email }}</p>
                  <p>Rôle : {{ membre.role || 'Non défini' }}</p>
                </div>
              </div>

              <p>
                Peut envoyer :
                <strong>{{ membre.PeutEnvoyer ? 'Oui' : 'Non' }}</strong>
              </p>

              <p>
                Peut gérer les demandes :
                <strong>{{ membre.PeutGererDemande ? 'Oui' : 'Non' }}</strong>
              </p>
            </ion-card-content>
          </ion-card>

          <p v-if="membres.length === 0" class="message-vide">
            Aucun membre trouvé dans ce groupe.
          </p>
        </section>

        <!-- SECTION FICHIERS -->
        <!-- SECTION FICHIERS -->
        <section v-if="sectionActive === 'fichiers'">

        <h3>Fichiers partagés ({{ fichiers.length }})</h3>

        <!-- Bouton d'envoi réservé aux membres autorisés -->
        <ion-button
            v-if="peutEnvoyer"
            expand="block"
            @click="$router.push(`/groupe/${groupId}/upload`)"
        >
            Envoyer un fichier
        </ion-button>

        <!-- Liste des fichiers -->
        <ion-card
            v-for="fichier in fichiers"
            :key="fichier.id"
        >
            <ion-card-content>

            <h2>{{ fichier.nom }}</h2>

            <p v-if="fichier.description">
                {{ fichier.description }}
            </p>

            <p>Format : {{ fichier.extension }}</p>

            <p>
                Taille : {{ formaterTaille(fichier.taille) }}
            </p>

            <p>Envoyé par : {{ fichier.uidEmetteur }}</p>

            <p>
                Date : {{ formaterDate(fichier.date_envoie) }}
            </p>

            <!-- Bouton de téléchargement -->
            <ion-button
                expand="block"
                :disabled="telechargementsEnCours.includes(fichier.id)"
                @click="telecharger(fichier)"
            >
                <ion-spinner
                v-if="telechargementsEnCours.includes(fichier.id)"
                name="crescent"
                />

                <span v-else>
                Télécharger
                </span>
            </ion-button>

            </ion-card-content>
        </ion-card>

        <p
            v-if="fichiers.length === 0"
            class="message-vide"
        >
            Aucun fichier n'a encore été partagé dans ce groupe.
        </p>

        </section>
        <h3>Fichiers partagés ({{ fichiers.length }})</h3>
        <ion-button
            v-if="peutEnvoyer"
            expand="block"
            @click="$router.push(`/groupe/${groupId}/upload`)"
            >
            <ion-icon :icon="add" slot="start" />
            Envoyer un fichier
        </ion-button>
      </div>

      <ion-text color="danger" v-if="erreur">
        <p>{{ erreur }}</p>
      </ion-text>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import { add } from 'ionicons/icons';
import { auth } from '@/services/firebase';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  IonCard,
  IonCardContent,
  IonSpinner,
  IonText
} from '@ionic/vue';

import {
  collection,
  doc,
  getDoc,
  getDocs
} from 'firebase/firestore';

import { db } from '@/services/firebase';
import { getFichiersGroupe } from '@/services/partageFichierService';
import {
  telechargerFichierPartage
} from '@/services/partageFichierService';
import type { FichierPartage } from '@/services/partageFichierService';

interface MembreGroupe {
  uid: string;
  nom: string;
  email: string;
  role: string;
  PeutEnvoyer: boolean;
  PeutGererDemande: boolean;
}

const route = useRoute();

const groupId = String(route.params.groupId);

const nomGroupe = ref('');
const sectionActive = ref('membres');
const membres = ref<MembreGroupe[]>([]);
const fichiers = ref<FichierPartage[]>([]);

const chargement = ref(true);
const erreur = ref('');

async function chargerNomGroupe() {
  const groupeRef = doc(db, 'groups123', groupId);
  const resultat = await getDoc(groupeRef);

  if (resultat.exists()) {
    nomGroupe.value = resultat.data().nom || 'Mon groupe';
  }
}
const peutEnvoyer = ref(false);
async function chargerMembres() {
  const membresRef = collection(
    db,
    'groups123',
    groupId,
    'membres'
  );

  const resultat = await getDocs(membresRef);

  membres.value = resultat.docs.map((documentMembre) => {
    const donneesMembre = documentMembre.data();

    return {
      uid: documentMembre.id,
      nom: donneesMembre.nom || 'Utilisateur',
      email: donneesMembre.email || '',
      role: donneesMembre.role || '',
      PeutEnvoyer: donneesMembre.PeutEnvoyer === true,
      PeutGererDemande: donneesMembre.PeutGererDemande === true
    };
  });
}
async function verifierPermissionEnvoi() {
  const uid = auth.currentUser?.uid;

  if (!uid) {
    peutEnvoyer.value = false;
    return;
  }

  const membreRef = doc(
    db,
    'groups123',
    groupId,
    'membres',
    uid
  );

  const resultat = await getDoc(membreRef);

  peutEnvoyer.value = resultat.exists()
    && resultat.data().PeutEnvoyer === true;

}
async function chargerFichiers() {
  try {
    console.log('Chargement des fichiers du groupe :', groupId);

    fichiers.value = await getFichiersGroupe(groupId);

    console.log('Fichiers récupérés :', fichiers.value);
  } catch (e) {
    console.error('Erreur récupération fichiers :', e);
    throw e;
  }
}

async function chargerDonnees() {
  chargement.value = true;
  erreur.value = '';

  try {
    await Promise.all([
      chargerNomGroupe(),
      chargerMembres(),
      chargerFichiers(),
      verifierPermissionEnvoi()
    ]);
    } catch (e: any) {
    console.error('Erreur de chargement du groupe :', e);

    console.error('Code erreur :', e.code);
    console.error('Message erreur :', e.message);

    erreur.value = `Erreur : ${e.code || ''} - ${e.message || 'Erreur inconnue'}`;
    } finally {
    chargement.value = false;
    }
}

function formaterTaille(taille: number): string {
  if (!taille) return '0 octet';

  if (taille < 1024) {
    return `${taille} octets`;
  }

  if (taille < 1024 * 1024) {
    return `${(taille / 1024).toFixed(2)} Ko`;
  }

  return `${(taille / (1024 * 1024)).toFixed(2)} Mo`;
}
const telechargementsEnCours = ref<string[]>([]);

async function telecharger(fichier: FichierPartage) {

  if (telechargementsEnCours.value.includes(fichier.id)) {
    return;
  }

  try {
    telechargementsEnCours.value.push(fichier.id);

    erreur.value = '';

    await telechargerFichierPartage(groupId, fichier);

  } catch (e: any) {

    console.error('Erreur de téléchargement :', e);

    erreur.value = e.message || 'Impossible de télécharger le fichier.';

  } finally {

    telechargementsEnCours.value =
      telechargementsEnCours.value.filter(
        id => id !== fichier.id
      );
  }
}
function formaterDate(date: any): string {
  if (!date) return 'Date inconnue';

  const valeur = typeof date.toDate === 'function'
    ? date.toDate()
    : new Date(date);

  return valeur.toLocaleString('fr-FR');
}

onMounted(chargerDonnees);
</script>

<style scoped>
h2 {
  font-size: 18px;
  font-weight: 600;
}

h3 {
  margin-top: 24px;
  margin-bottom: 16px;
}

ion-segment {
  margin-top: 20px;
}

ion-card {
  margin: 12px 0;
  border-radius: 12px;
}

ion-card-content p {
  margin: 8px 0;
  color: var(--ion-color-medium);
}

.etat {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 40px;
  gap: 12px;
}

.message-vide {
  text-align: center;
  margin-top: 30px;
  color: var(--ion-color-medium);
}
</style>