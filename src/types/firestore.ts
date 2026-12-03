export enum RoleMembre {
  EMETTEUR = 'EMETTEUR',
  RECEPTEUR = 'RECEPTEUR'
}

export enum StatutDemande {
  EN_ATTENTE = 'EN_ATTENTE',
  ACCEPTEE = 'ACCEPTEE',
  REFUSEE = 'REFUSEE'
}

export interface Groupe {
  id: string;
  nom: string;
  description: string;
  date_creation: any;
  nombreMembres?: number;
  role?: RoleMembre;
  PeutEnvoyer?: boolean;
}

export interface DemandeAdhesion {
  id: string;
  userId: string;
  groupId: string;
  status: StatutDemande;
  date_envoie: any;
  nomGroupe?: string;
}

export interface DemandeAdhesion {
  id: string;
  userId: string;
  groupId: string;
  status: StatutDemande;
  date_envoie: any;
  nomGroupe?: string;
  nomDemandeur?: string;
}