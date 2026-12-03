import { supabase } from './supabase';

const BUCKET_NAME = 'ITShare_bucket';

/**
 * Générer un chemin unique pour chaque fichier.
 */
function genererCheminStockage(
  groupId: string,
  fichier: File
): string {
  const extension = fichier.name.includes('.')
    ? fichier.name.split('.').pop()
    : 'bin';

  const identifiant = crypto.randomUUID();

  return `${groupId}/${identifiant}.${extension}`;
}

/**
 * Envoyer un fichier dans Supabase Storage.
 */
export async function uploadFichier(
  groupId: string,
  fichier: File
): Promise<string> {

  if (!groupId.trim()) {
    throw new Error('Identifiant du groupe invalide.');
  }

  const cheminStockage = genererCheminStockage(
    groupId,
    fichier
  );

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(cheminStockage, fichier, {
      cacheControl: '3600',
      upsert: false
    });

  if (error) {
    throw new Error(`Erreur lors de l'upload : ${error.message}`);
  }

  return cheminStockage;
}

/**
 * Télécharger un fichier depuis Supabase Storage.
 */
export async function downloadFichier(
  cheminStockage: string
): Promise<Blob> {

  const { data, error } = await supabase.storage
    .from(BUCKET_NAME)
    .download(cheminStockage);

  if (error) {
    throw new Error(`Erreur lors du téléchargement : ${error.message}`);
  }

  if (!data) {
    throw new Error('Le fichier est introuvable.');
  }

  return data;
}

/**
 * Supprimer un fichier de Supabase Storage.
 */
export async function supprimerFichier(
  cheminStockage: string
): Promise<void> {

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .remove([cheminStockage]);

  if (error) {
    throw new Error(`Erreur lors de la suppression : ${error.message}`);
  }
}