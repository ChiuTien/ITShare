import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  PushNotifications,
  type ActionPerformed,
  type PushNotificationSchema,
  type Token
} from '@capacitor/push-notifications';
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

export async function activerNotificationsNatives(): Promise<string> {
  const user = auth.currentUser;
  const platform = Capacitor.getPlatform();

  if (!user) {
    throw new Error('Connecte-toi pour activer les notifications.');
  }
  if (!Capacitor.isNativePlatform() || (platform !== 'android' && platform !== 'ios')) {
    throw new Error('Cette fonction est réservée à l’application Android/iOS.');
  }

  let permission = await PushNotifications.checkPermissions();
  if (permission.receive !== 'granted') {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== 'granted') {
    throw new Error('L’autorisation des notifications a été refusée.');
  }

  if (Capacitor.getPlatform() === 'android') {
    await PushNotifications.createChannel({
      id: 'itshare-fichiers',
      name: 'Fichiers partagés',
      description: 'Notifications des nouveaux fichiers dans vos groupes',
      importance: 4
    });
  }

  let registrationListener: PluginListenerHandle | undefined;
  let errorListener: PluginListenerHandle | undefined;
  let timeout: ReturnType<typeof setTimeout> | undefined;

  try {
    let resolveToken!: (token: string) => void;
    let rejectToken!: (error: Error) => void;
    const tokenPromise = new Promise<string>((resolve, reject) => {
      resolveToken = resolve;
      rejectToken = reject;
    });

    [registrationListener, errorListener] = await Promise.all([
      PushNotifications.addListener('registration', (registration: Token) => {
        void enregistrerJetonPush(user.uid, registration.value, platform)
          .then(() => resolveToken(registration.value), rejectToken);
      }),
      PushNotifications.addListener('registrationError', (error) => {
        rejectToken(new Error(error.error));
      })
    ]);

    await PushNotifications.register();

    const delaiMaximum = new Promise<never>((_, reject) => {
      timeout = setTimeout(
        () => reject(new Error('Délai dépassé lors de la récupération du jeton push.')),
        30000
      );
    });

    return await Promise.race([tokenPromise, delaiMaximum]);
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
    await Promise.all([
      registrationListener?.remove(),
      errorListener?.remove()
    ]);
  }
}

export async function ecouterNotificationsNatives(
  onReceived: (notification: PushNotificationSchema) => void,
  onOpened: (action: ActionPerformed) => void
): Promise<() => Promise<void>> {
  if (!Capacitor.isNativePlatform()) {
    throw new Error('Cette fonction est réservée à l’application Android/iOS.');
  }

  const listeners = await Promise.all([
    PushNotifications.addListener('pushNotificationReceived', onReceived),
    PushNotifications.addListener('pushNotificationActionPerformed', onOpened)
  ]);

  return async () => {
    await Promise.all(listeners.map((listener) => listener.remove()));
  };
}
