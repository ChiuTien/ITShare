import { initializeApp } from 'firebase-admin/app';
import {
  FieldValue,
  getFirestore,
  type DocumentReference,
} from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { logger } from 'firebase-functions';
import {
  onDocumentCreated,
  onDocumentUpdated,
} from 'firebase-functions/v2/firestore';

initializeApp();

const db = getFirestore();

export const ajouterMembreApresAcceptation = onDocumentUpdated('demande_adhesion/{demandeId}', async (event) => {
  const avant = event.data?.before.data();
  const apres = event.data?.after.data();

  if (!avant || !apres || avant.status === 'ACCEPTEE' || apres.status !== 'ACCEPTEE') {
    return;
  }

  const userId = apres.userId ?? apres.userID;
  const groupId = apres.groupId ?? apres.groupID;

  if (typeof userId !== 'string' || typeof groupId !== 'string') {
    throw new Error(`Demande ${event.params.demandeId} sans userId ou groupId valide.`);
  }

  const membreRef = db.collection('groups123').doc(groupId).collection('membres').doc(userId);

  await db.runTransaction(async (transaction) => {
    const membreSnap = await transaction.get(membreRef);

    if (membreSnap.exists) {
      logger.info('Le membre existe déjà; aucune création nécessaire.', {
        demandeId: event.params.demandeId,
        groupId,
        userId,
      });
      return;
    }

    transaction.create(membreRef, {
      role: 'RECEPTEUR',
      PeutEnvoyer: false,
      date_entree: FieldValue.serverTimestamp(),
    });
  });

  logger.info('Membre ajouté après acceptation de la demande.', {
    demandeId: event.params.demandeId,
    groupId,
    userId,
  });
});

export const notifierMembresNouveauFichier = onDocumentCreated(
  'groups123/{groupId}/fichiers/{fileId}',
  async (event) => {
    const fichier = event.data?.data();
    const { groupId, fileId } = event.params;

    if (!fichier || typeof fichier.uidEmetteur !== 'string') {
      logger.error('Métadonnées de fichier invalides; notifications ignorées.', {
        groupId,
        fileId,
      });
      return;
    }

    const membresSnap = await db
      .collection('groups123')
      .doc(groupId)
      .collection('membres')
      .get();
    const destinataires = membresSnap.docs.filter(
      (membre) => membre.id !== fichier.uidEmetteur,
    );

    const tokensParDocument = await Promise.all(
      destinataires.map(async (membre) => {
        const tokensSnap = await db
          .collection('users123')
          .doc(membre.id)
          .collection('pushTokens')
          .get();

        return tokensSnap.docs.map((tokenDoc) => {
          const token: unknown = tokenDoc.get('token');
          return {
            ref: tokenDoc.ref,
            token,
          };
        });
      }),
    );
    const tokens = tokensParDocument.flat().filter(
      (entry): entry is { ref: DocumentReference; token: string } =>
        typeof entry.token === 'string' && entry.token.length > 0,
    );

    if (tokens.length === 0) {
      logger.info('Aucun jeton push actif pour les membres du groupe.', {
        groupId,
        fileId,
        recipientCount: destinataires.length,
      });
      return;
    }

    const groupeSnap = await db.collection('groups123').doc(groupId).get();
    const nomGroupe = groupeSnap.get('nom') ?? 'un groupe';
    const nomEmetteur = fichier.nomEmetteur ?? 'Un membre';
    const nomFichier = fichier.nom ?? 'un fichier';
    const titre = `Nouveau fichier dans ${nomGroupe}`;
    const corps = `${nomEmetteur} a partagé ${nomFichier}`;

    for (let debut = 0; debut < tokens.length; debut += 500) {
      const lot = tokens.slice(debut, debut + 500);
      const resultat = await getMessaging().sendEachForMulticast({
        tokens: lot.map((entry) => entry.token),
        notification: { title: titre, body: corps },
        data: {
          groupId,
          fileId,
          route: `/groupe/${groupId}`,
        },
        webpush: {
          notification: {
            icon: '/favicon.png',
            tag: `fichier-${fileId}`,
          },
        },
        android: {
          notification: { channelId: 'itshare-fichiers' },
        },
        apns: {
          payload: { aps: { sound: 'default' } },
        },
      });

      const jetonsInvalides = resultat.responses.flatMap((reponse, index) => {
        const code = reponse.error?.code;
        return code === 'messaging/registration-token-not-registered'
          || code === 'messaging/invalid-registration-token'
          ? [lot[index].ref]
          : [];
      });
      await Promise.all(jetonsInvalides.map((ref) => ref.delete()));

      logger.info('Notifications push envoyées après partage de fichier.', {
        groupId,
        fileId,
        successCount: resultat.successCount,
        failureCount: resultat.failureCount,
        staleTokenCount: jetonsInvalides.length,
      });
    }
  },
);
