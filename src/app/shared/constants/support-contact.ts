/**
 * Coordonnées du service client Allo Dakar, affichées partout où l'application renvoie vers
 * l'équipe (annulation à moins de 24 h du départ, page Contact, bas de page…).
 * À modifier ici uniquement : un seul endroit pour toute l'interface.
 */
export const SUPPORT_CONTACT = {
  /** Affichage lisible */
  phoneDisplay: '77 922 16 82',
  /** Format international pour les liens tel: et WhatsApp */
  phoneIntl: '+221779221682',
  email: 'd.sene2005@gmail.com',
} as const;

export const SUPPORT_TEL_LINK = `tel:${SUPPORT_CONTACT.phoneIntl}`;
export const SUPPORT_MAIL_LINK = `mailto:${SUPPORT_CONTACT.email}`;
export const SUPPORT_WHATSAPP_LINK = `https://wa.me/${SUPPORT_CONTACT.phoneIntl.replace('+', '')}`;
