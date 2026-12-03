<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button default-href="/home" />
        </ion-buttons>
        <ion-title>Diagnostic Firestore</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">

      <ion-button expand="block" @click="chargerDonnees">
        Actualiser les données
      </ion-button>

      <p v-if="chargement">Chargement des données...</p>

      <p v-if="erreur" class="erreur">
        {{ erreur }}
      </p>

      <h2>Résultat du diagnostic</h2>

      <pre v-if="diagnostic">{{ diagnostic }}</pre>

    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { ref } from 'vue';

import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonButtons,
  IonBackButton,
  IonButton,
  onIonViewWillEnter
} from '@ionic/vue';

import {
  collection,
  doc,
  getDoc,
  getDocs
} from 'firebase/firestore';

import { auth, db } from '@/services/firebase';

const chargement = ref(false);
const erreur = ref('');
const diagnostic = ref('');

async function chargerDonnees() {
  chargement.value = true;
  erreur.value = '';
  diagnostic.value = '';

  try {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      throw new Error("Aucun utilisateur connecté.");
    }

    const resultat: any = {
      utilisateurConnecte: {
        uid: uid,
        email: auth.currentUser?.email
      },
      documentUtilisateur: null,
      groupes: []
    };

    // 1. Lire le document de l'utilisateur
    const userRef = doc(db, 'users123', uid);
    const userSnap = await getDoc(userRef);

    resultat.documentUtilisateur = {
      chemin: userRef.path,
      existe: userSnap.exists(),
      donnees: userSnap.exists() ? userSnap.data() : null
    };

    // 2. Récupérer tous les groupes
    const groupesRef = collection(db, 'groups123');
    const groupesSnap = await getDocs(groupesRef);

    resultat.nombreGroupes = groupesSnap.size;

    // 3. Parcourir chaque groupe et ses membres
    for (const groupeDoc of groupesSnap.docs) {

      const membresRef = collection(
        db,
        'groups123',
        groupeDoc.id,
        'membres'
      );

      const membresSnap = await getDocs(membresRef);

      const membres: any[] = [];

      membresSnap.forEach((membreDoc) => {
        membres.push({
          idDocument: membreDoc.id,
          chemin: membreDoc.ref.path,
          donnees: membreDoc.data(),
          correspondAuUtilisateurConnecte:
            membreDoc.id === uid
        });
      });

      resultat.groupes.push({
        idDocument: groupeDoc.id,
        chemin: groupeDoc.ref.path,
        donnees: groupeDoc.data(),
        nombreMembres: membresSnap.size,
        membres: membres
      });
    }

    diagnostic.value = JSON.stringify(resultat, null, 2);

    console.log("DIAGNOSTIC FIRESTORE :", resultat);

  } catch (e: any) {
    erreur.value = e.message || "Erreur lors de la lecture Firestore.";
    console.error("Erreur diagnostic :", e);
  } finally {
    chargement.value = false;
  }
}

onIonViewWillEnter(() => {
  chargerDonnees();
});
</script>

<style scoped>
pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: #f2f2f2;
  padding: 12px;
  border-radius: 8px;
  font-size: 12px;
}

.erreur {
  color: red;
}
</style>