import { WebStorageStateStore } from 'oidc-client-ts';

export const oidcConfig = {
  authority: 'http://localhost/api/identity',
  client_id: 'trombinoscope',
  redirect_uri: 'http://localhost:5173/auth/callback',
  post_logout_redirect_uri: 'http://localhost:5173',
  response_type: 'code',
  scope: 'openid profile email offline_access',
  automaticSilentRenew: true,
  
  // Forcer le stockage du state et du user dans localStorage
  userStore: new WebStorageStateStore({ store: window.localStorage }),
  stateStore: new WebStorageStateStore({ store: window.localStorage }),
  
  // Nettoyer l'URL après le traitement du callback
  onSigninCallback: () => {
    window.history.replaceState({}, document.title, window.location.pathname);
  },
};