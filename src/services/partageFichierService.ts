import { Capacitor, registerPlugin } from '@capacitor/core';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { collection, doc, setDoc, serverTimestamp, getDocs, orderBy, query, getDoc } from 'firebase/firestore';

import { auth, db } from './firebase';
import { getNomsPublicsUtilisateurs } from './profilService';
import { supabase } from './supabase';

const BUCKET_NAME = 'ITShare_bucket';

interface PublicDownloadsPlugin {
  download(options: { url: string; fileName: string }): Promise<{ downloadId: number }>;
  getProgress(options: { downloadId: number }): Promise<{
    state: 'pending' | 'complete' | 'failed';
    progress?: number;
    reason?: number;
  }>;
}

const publicDownloads = registerPlugin<PublicDownloadsPlugin>('PublicDownloads');

type ProgressionTelechargement = (pourcentage: number | null) => void;

async function messageErreurFonction(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError) {
    let responseText = '';

    try {
      responseText = await error.context.clone().text();
      const body: unknown = JSON.parse(responseText);
      let detail: unknown;

      if (typeof body === 'object' && body !== null) {
        if ('error' in body && typeof body.error === 'string') {
          detail = body.error;
        } else if ('message' in body && typeof body.message === 'string') {
          detail = body.message;
        }
      }

      if (typeof detail === 'string') {
        return `${detail} (HTTP ${error.context.status})`;
      }
    } catch (parseError) {
      if (!(parseError instanceof SyntaxError)) {
        throw parseError;
      }
    }

    if (responseText.trim()) {
      return `HTTP ${error.context.status}: ${responseText}`;
    }
    return `HTTP ${error.context.status}: ${error.message}`;
  }

  return error instanceof Error ? error.message : 'Erreur inconnue.';
}

interface UrlUploadFichier {
  cheminStockage: string;
  token: string;
}
interface UrlDownloadFichier {
  url: string;
}

export interface FichierPartage {
  id: string;
  nom: string;
  description: string;
  extension: string;
  taille: number;
  typeMime: string;
  cheminStockage: string;
  uidEmetteur: string;
  nomEmetteur?: string;
  date_envoie: any;
}

/**
 * Envoyer un fichier dans Supabase
 * puis enregistrer ses informations dans Firestore.
 */
export async function partagerFichier(groupId: string, fichier: File, description: string): Promise<string> {
  const utilisateur = auth.currentUser;

  if (!utilisateur) {
    throw new Error('Vous devez être connecté pour partager un fichier.');
  }

  if (!groupId.trim()) {
    throw new Error('Identifiant du groupe invalide.');
  }
  // Vérifier les permissions du membre dans le groupe
  const membreRef = doc(db, 'groups123', groupId, 'membres', utilisateur.uid);

  const membreSnapshot = await getDoc(membreRef);

  if (!membreSnapshot.exists()) {
    throw new Error('Vous ne faites pas partie de ce groupe.');
  }

  if (membreSnapshot.data().PeutEnvoyer !== true) {
    throw new Error('Vous n’avez pas la permission d’envoyer des fichiers.');
  }

  if (!fichier) {
    throw new Error('Aucun fichier sélectionné.');
  }

  const profilEmetteur = await getDoc(doc(db, 'users123', utilisateur.uid));
  const nomEmetteur = profilEmetteur.exists()
    ? profilEmetteur.data().nom
    : utilisateur.displayName || utilisateur.email?.split('@')[0] || 'Utilisateur';

  // 1. Préparer la référence Firestore
  const fichiersRef = collection(db, 'groups123', groupId, 'fichiers');

  const nouveauFichierRef = doc(fichiersRef);

  // 2. Demander une URL d'upload après vérification côté serveur.
  const extension = fichier.name.includes('.') ? fichier.name.split('.').pop()!.toLowerCase() : '';

  const firebaseToken = await utilisateur.getIdToken();
  const { data: upload, error: erreurPreparation } = await supabase.functions.invoke<UrlUploadFichier>(
    'storage-upload',
    {
      body: {
        action: 'create-upload',
        groupId,
        extension,
      },
      headers: {
        Authorization: `Bearer ${firebaseToken}`,
      },
    },
  );

  if (erreurPreparation) {
    throw new Error(`Impossible de préparer l'envoi du fichier : ${await messageErreurFonction(erreurPreparation)}`, {
      cause: erreurPreparation,
    });
  }

  if (!upload) {
    throw new Error("La fonction d'upload n'a retourné aucun jeton.");
  }

  // 3. Envoyer le fichier dans Supabase
  const { error: erreurUpload } = await supabase.storage
    .from(BUCKET_NAME)
    .uploadToSignedUrl(upload.cheminStockage, upload.token, fichier, {
      cacheControl: '3600',
    });

  if (erreurUpload) {
    throw new Error(`Impossible d'envoyer le fichier : ${erreurUpload.message}`);
  }

  // 4. Enregistrer les métadonnées dans Firestore
  try {
    await setDoc(nouveauFichierRef, {
      nom: fichier.name,
      description: description.trim(),
      extension: extension,
      taille: fichier.size,
      typeMime: fichier.type || 'application/octet-stream',
      cheminStockage: upload.cheminStockage,
      uidEmetteur: utilisateur.uid,
      nomEmetteur,
      date_envoie: serverTimestamp(),
    });

    return nouveauFichierRef.id;
  } catch (erreur) {
    // Si Firestore échoue, supprimer le fichier déjà envoyé
    try {
      const { error: erreurNettoyage } = await supabase.functions.invoke('storage-upload', {
        body: {
          action: 'delete-orphan',
          cheminStockage: upload.cheminStockage,
        },
        headers: {
          Authorization: `Bearer ${firebaseToken}`,
        },
      });

      if (erreurNettoyage) {
        throw erreurNettoyage;
      }
    } catch (erreurNettoyage) {
      console.error('Échec du nettoyage du fichier Supabase :', erreurNettoyage);
      throw new Error(
        'Le fichier a été envoyé, mais son enregistrement Firestore a échoué et le fichier temporaire n’a pas pu être supprimé.',
        { cause: erreurNettoyage },
      );
    }

    const detailErreur = erreur instanceof Error ? ` ${erreur.message}` : '';
    throw new Error(
      `Le fichier a été envoyé, mais ses informations n'ont pas pu être enregistrées dans Firestore.${detailErreur}`,
      { cause: erreur },
    );
  }
}
/**
 * Récupérer tous les fichiers partagés dans un groupe.
 */
export async function getFichiersGroupe(groupId: string): Promise<FichierPartage[]> {
  if (!groupId.trim()) {
    throw new Error('Identifiant du groupe invalide.');
  }

  // Référence vers la sous-collection fichiers du groupe
  const fichiersRef = collection(db, 'groups123', groupId, 'fichiers');

  // Trier les fichiers du plus récent au plus ancien
  const requete = query(fichiersRef, orderBy('date_envoie', 'desc'));

  // Exécuter la requête
  const resultat = await getDocs(requete);

  // Transformer les documents Firestore en objets TypeScript
  const fichiersSansNom = resultat.docs.map((document) => ({
    id: document.id,
    ...(document.data() as Omit<FichierPartage, 'id'>),
  }));
  const nomsPublics = await getNomsPublicsUtilisateurs(
    fichiersSansNom.filter((fichier) => !fichier.nomEmetteur).map((fichier) => fichier.uidEmetteur),
  );
  const fichiers = fichiersSansNom.map((fichier) => ({
    ...fichier,
    nomEmetteur: fichier.nomEmetteur || nomsPublics[fichier.uidEmetteur] || '',
  }));

  return fichiers;
}

/**
 * Télécharger un fichier partagé depuis Supabase.
 * L'accès est accordé par une URL temporaire.
 */
export async function telechargerFichierPartage(
  groupId: string,
  fichier: FichierPartage,
  onProgress?: ProgressionTelechargement,
): Promise<void> {
  const utilisateur = auth.currentUser;

  if (!utilisateur) {
    throw new Error('Vous devez être connecté pour télécharger un fichier.');
  }

  if (!groupId.trim() || !fichier.cheminStockage) {
    throw new Error('Informations du fichier invalides.');
  }

  // Récupérer le token Firebase
  const firebaseToken = await utilisateur.getIdToken();

  // Demander une URL temporaire à notre Edge Function
  const { data, error } = await supabase.functions.invoke<UrlDownloadFichier>('storage-upload', {
    body: {
      action: 'create-download',
      groupId,
      fichierId: fichier.id,
      cheminStockage: fichier.cheminStockage,
    },
    headers: {
      Authorization: `Bearer ${firebaseToken}`,
    },
  });

  if (error) {
    throw new Error(`Impossible de préparer le téléchargement : ${await messageErreurFonction(error)}`);
  }

  if (!data?.url) {
    throw new Error('Aucune URL de téléchargement reçue.');
  }

  if (Capacitor.getPlatform() === 'android') {
    const nomFichier = fichier.nom.replace(/[\\/:*?"<>|]/g, '_');
    const { downloadId } = await publicDownloads.download({
      url: data.url,
      fileName: `${fichier.id}-${nomFichier}`,
    });

    while (true) {
      const resultat = await publicDownloads.getProgress({ downloadId });

      if (resultat.state === 'complete') {
        onProgress?.(100);
        return;
      }

      if (resultat.state === 'failed') {
        throw new Error(`Le téléchargement a échoué (code Android ${resultat.reason ?? 'inconnu'}).`);
      }

      onProgress?.(typeof resultat.progress === 'number' ? resultat.progress : null);
      await new Promise((resolve) => setTimeout(resolve, 750));
    }
  }

  // Récupérer le contenu du fichier
  const response = await fetch(data.url);

  if (!response.ok) {
    throw new Error('Impossible de récupérer le fichier depuis Supabase.');
  }

  const blob = await response.blob();

  // Créer un lien de téléchargement
  const urlLocale = URL.createObjectURL(blob);

  const lien = document.createElement('a');
  lien.href = urlLocale;
  lien.download = fichier.nom;

  document.body.appendChild(lien);
  lien.click();

  document.body.removeChild(lien);

  // Libérer la mémoire
  setTimeout(() => {
    URL.revokeObjectURL(urlLocale);
  }, 1000);
}
