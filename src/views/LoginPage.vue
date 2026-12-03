<template>
  <ion-page>
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ isRegister ? 'Créer un compte' : 'Connexion' }}</ion-title>
      </ion-toolbar>
    </ion-header>

    <ion-content class="ion-padding">
      <div class="auth-box">
        <h2>ITShare</h2>
        <p class="subtitle">
          {{ isRegister ? 'Inscris-toi pour partager des fichiers en ligne' : 'Connecte-toi pour accéder à tes partages' }}
        </p>

        <ion-item fill="outline" class="ion-margin-bottom">
          <ion-label position="stacked">Adresse e-mail</ion-label>
          <ion-input
            v-model="email"
            type="email"
            placeholder="exemple@domaine.com"
            autocomplete="email"
          />
        </ion-item>

        <ion-item fill="outline" class="ion-margin-bottom">
          <ion-label position="stacked">Mot de passe</ion-label>
          <ion-input
            v-model="password"
            type="password"
            placeholder="Minimum 6 caractères"
            autocomplete="current-password"
          />
        </ion-item>

        <ion-text color="danger" v-if="errorMsg">
          <p class="error-text">{{ errorMsg }}</p>
        </ion-text>

        <ion-button
          expand="block"
          :disabled="loading"
          @click="submitAuth"
        >
          <ion-spinner v-if="loading" name="crescent" />
          <span v-else>{{ isRegister ? "S'inscrire" : 'Se connecter' }}</span>
        </ion-button>

        <ion-button
          expand="block"
          fill="clear"
          :disabled="loading"
          @click="toggleMode"
        >
          {{ isRegister ? 'Déjà un compte ? Se connecter' : 'Pas de compte ? Créer un compte' }}
        </ion-button>
      </div>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import {
  doc,
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { db } from '@/services/firebase';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  IonPage,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonText,
  IonSpinner,
} from '@ionic/vue';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  type User,
} from 'firebase/auth';
import { auth } from '@/services/firebase'; // adapte le chemin si ton fichier est ailleurs

const router = useRouter();

const email = ref('');
const password = ref('');
const isRegister = ref(false);
const loading = ref(false);
const errorMsg = ref('');

function toggleMode() {
  isRegister.value = !isRegister.value;
  errorMsg.value = '';
}
async function createUserProfile(user: User, isNewAccount: boolean) {
  const userRef = doc(db, 'users123', user.uid);

  await setDoc(
    userRef,
    {
      nom: user.displayName ?? user.email?.split('@')[0] ?? 'Utilisateur',
      email: user.email,
      ...(isNewAccount ? { dateCreation: serverTimestamp() } : {})
    },
    { merge: true }
  );
}

function formatError(error: unknown): string {
  const firebaseError = error instanceof FirebaseError ? error : null;

  if (firebaseError?.code === 'permission-denied') {
    return 'Le compte est connecté, mais Firestore refuse la création du profil. Vérifie les règles de users123.';
  }

  const code = firebaseError?.code ?? '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Adresse e-mail invalide.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'E-mail ou mot de passe incorrect.';
    case 'auth/email-already-in-use':
      return 'Cette adresse e-mail est déjà utilisée.';
    case 'auth/weak-password':
      return 'Le mot de passe doit contenir au moins 6 caractères.';
    default:
      return `Erreur Firebase (${code || 'inconnue'}): ${firebaseError?.message ?? 'Vérifie ta connexion et les règles Firestore.'}`;
  }
}

async function submitAuth() {
  errorMsg.value = '';

  if (!email.value.trim() || !password.value) {
    errorMsg.value = 'Remplis l’e-mail et le mot de passe.';
    return;
  }

  loading.value = true;

  try {
    let userCredential;

    if (isRegister.value) {
      // Création du compte Firebase Authentication
      userCredential = await createUserWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );
    } else {
      // Connexion au compte existant
      userCredential = await signInWithEmailAndPassword(
        auth,
        email.value.trim(),
        password.value
      );
    }

    // Création du profil Firestore s'il n'existe pas encore
    await createUserProfile(userCredential.user, isRegister.value);

    await router.replace('/home');

  } catch (err: unknown) {
    console.error(err);
    errorMsg.value = formatError(err);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.auth-box {
  max-width: 420px;
  margin: 24px auto;
}

.subtitle {
  opacity: 0.75;
  margin-bottom: 20px;
}

.error-text {
  font-size: 0.9rem;
  margin: 8px 0 12px;
}
</style>