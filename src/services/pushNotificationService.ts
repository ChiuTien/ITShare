import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc
} from 'firebase/firestore';
import {
  deleteToken,
  getMessaging,
  getToken,
  isSupported,
  onMessage
} from 'firebase/messaging';
import type { Messaging } from 'firebase/messaging';

import app, { auth, db } from './firebase';

type PushPlatform = 'web' | 'android' | 'ios';

let messaging: Messaging | undefined;

async function getWebMessaging(): Promise<Messaging> {
  if (!(await isSupported())) {
    throw new Error('Les notifications push ne sont pas supportées par ce navigateur.');
  }

  messaging ??= getMessaging(app);
  return messaging;
}

export async function enregistrerJetonPush(
  uid: string,
  token: string,
  platform: PushPlatform
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== uid) {
    throw new Error('Un utilisateur connecté est requis pour enregistrer ce jeton.');
  }

  if (!token.trim()) {
    throw new Error('Le jeton de notification est vide.');
  }

  await setDoc(
    doc(db, 'users123', uid, 'pushTokens', encodeURIComponent(token)),
    {
      token,
      platform,
      updatedAt: serverTimestamp()
    }
  );
}

export async function activerNotificationsWeb(): Promise<string> {
  if (!auth.currentUser) {
    throw new Error('Connecte-toi pour activer les notifications.');
  }

  if (!('serviceWorker' in navigator)) {
    throw new Error('Les notifications push ne sont pas supportées par ce navigateur.');
  }
  const webMessaging = await getWebMessaging();

  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;
  if (!vapidKey) {
    throw new Error('La variable VITE_FIREBASE_VAPID_KEY doit être configurée.');
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }
  if (permission !== 'granted') {
    throw new Error('L’autorisation des notifications a été refusée.');
  }

  const registration = await navigator.serviceWorker.register(
    '/firebase-messaging-sw.js'
  );
  const token = await getToken(webMessaging, {
    vapidKey,
    serviceWorkerRegistration: registration
  });

  if (!token) {
    throw new Error('Firebase n’a pas fourni de jeton pour les notifications.');
  }

  await enregistrerJetonPush(auth.currentUser.uid, token, 'web');
  return token;
}

export async function desactiverNotificationsWeb(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    return;
  }
  const webMessaging = await getWebMessaging();

  const token = await getToken(webMessaging);
  if (token) {
    await deleteDoc(
      doc(db, 'users123', user.uid, 'pushTokens', encodeURIComponent(token))
    );
    await deleteToken(webMessaging);
  }
}

export async function ecouterNotificationsWeb(
  callback: (title: string, body: string, route: string) => void
): Promise<() => void> {
  const webMessaging = await getWebMessaging();
  return onMessage(webMessaging, (payload) => {
    callback(
      payload.notification?.title ?? 'ITShare',
      payload.notification?.body ?? 'Un nouveau fichier a été partagé.',
      payload.data?.route ?? '/'
    );
  });
}
