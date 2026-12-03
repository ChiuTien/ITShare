import {
  collection,
  doc,
  setDoc,
  serverTimestamp,
  getDocs,
  orderBy,
  query,
  getDoc
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { supabase } from './supabase';

const BUCKET_NAME = 'ITShare_bucket';

export interface FichierPartage {
  id: string;
  nom: string;
  description: string;
  extension: string;
  taille: number;
  typeMime: string;
  cheminStockage: string;
  uidEmetteur: string;
  date_envoie: any;
}

/**
 * Envoyer un fichier dans Supabase
 * puis enregistrer ses informations dans Firestore.
 */
export async function partagerFichier(
  groupId: string,
  fichier: File,
  description: string
): Promise<string> {

  const utilisateur = auth.currentUser;

  if (!utilisateur) {
    throw new Error('Vous devez être connecté pour partager un fichier.');
  }

  if (!groupId.trim()) {
    throw new Error('Identifiant du groupe invalide.');
  }
  // Vérifier les permissions du membre dans le groupe
    const membreRef = doc(
    db,
    'groups123',
    groupId,
    'membres',
    utilisateur.uid
    );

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

  // 1. Préparer la référence Firestore
  const fichiersRef = collection(
    db,
    'groups123',
    groupId,
    'fichiers'
  );

  const nouveauFichierRef = doc(fichiersRef);

  // 2. Générer un chemin unique dans Supabase
  const extension = fichier.name.includes('.')
    ? fichier.name.split('.').pop()!.toLowerCase()
    : '';

  const identifiantUnique = crypto.randomUUID();

  const cheminStockage =
    `${groupId}/${identifiantUnique}${extension ? '.' + extension : ''}`;

  // 3. Envoyer le fichier dans Supabase
  const { error: erreurUpload } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(cheminStockage, fichier, {
      cacheControl: '3600',
      upsert: false
    });

  if (erreurUpload) {
    throw new Error(
      `Impossible d'envoyer le fichier : ${erreurUpload.message}`
    );
  }

  // 4. Enregistrer les métadonnées dans Firestore
  try {

    await setDoc(nouveauFichierRef, {
      nom: fichier.name,
      description: description.trim(),
      extension: extension,
      taille: fichier.size,
      typeMime: fichier.type || 'application/octet-stream',
      cheminStockage: cheminStockage,
      uidEmetteur: utilisateur.uid,
      date_envoie: serverTimestamp()
    });

    return nouveauFichierRef.id;

  } catch (erreur) {

    // Si Firestore échoue, supprimer le fichier déjà envoyé
    await supabase.storage
      .from(BUCKET_NAME)
      .remove([cheminStockage]);

    throw new Error(
      'Le fichier a été envoyé, mais ses informations n\'ont pas pu être enregistrées dans Firestore.'
    );
  }
}
/**
 * Récupérer tous les fichiers partagés dans un groupe.
 */
export async function getFichiersGroupe(
  groupId: string
): Promise<FichierPartage[]> {

  if (!groupId.trim()) {
    throw new Error('Identifiant du groupe invalide.');
  }

  // Référence vers la sous-collection fichiers du groupe
  const fichiersRef = collection(
    db,
    'groups123',
    groupId,
    'fichiers'
  );

  // Trier les fichiers du plus récent au plus ancien
  const requete = query(
    fichiersRef,
    orderBy('date_envoie', 'desc')
  );

  // Exécuter la requête
  const resultat = await getDocs(requete);

  // Transformer les documents Firestore en objets TypeScript
  const fichiers: FichierPartage[] = resultat.docs.map(
    (document) => ({
      id: document.id,
      ...(document.data() as Omit<FichierPartage, 'id'>)
    })
  );

  return fichiers;
}