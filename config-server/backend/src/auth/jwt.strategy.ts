/**
 * Stratégie d'authentification JWT (JSON Web Token) pour NestJS via Passport.
 *
 * RÔLE :
 * Ce fichier est l'équivalent NestJS de la vérification de jeton décrite dans
 * la section 5 d'INTEGRATION.md. Au lieu de vérifier le JWT manuellement dans
 * un middleware Express, on utilise le mécanisme de « stratégie Passport » de NestJS
 * qui s'intègre naturellement avec les Guards et les décorateurs.
 *
 * COMMENT ÇA MARCHE :
 * 1. Quand une requête arrive sur une route protégée, le Guard (`JwtAuthGuard`)
 *    déclenche cette stratégie.
 * 2. `passport-jwt` extrait le JWT du header `Authorization: Bearer <token>`
 *    (ou du cookie `session`, selon la configuration).
 * 3. `jwks-rsa` télécharge automatiquement les clés publiques RS256 depuis le JWKS
 *    d'identity (`IDENTITY_URL/.well-known/jwks.json`) et les met en cache.
 * 4. La signature du JWT est vérifiée avec ces clés publiques.
 * 5. Les claims (`sub`, `email`, `name`, `roles`, `perms`, etc.) sont extraits
 *    et injectés dans `req.user` pour toute la durée de la requête.
 *
 * CONTRÔLES OBLIGATOIRES (cf. INTEGRATION.md section 5) :
 * - Algorithme : RS256 uniquement
 * - Issuer (`iss`) : doit correspondre à l'URL d'identity
 * - Audience (`aud`) : doit être `odc-campus`
 * - Expiration (`exp`) : vérifiée automatiquement par passport-jwt
 */

import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, ExtractJwt } from 'passport-jwt';
import { passportJwtSecret } from 'jwks-rsa';

/**
 * L'URL du serveur identity, lue depuis la variable d'environnement IDENTITY_URL.
 * En local sans Docker : http://localhost:4001
 * En local avec Docker : http://localhost/api/identity
 * (cf. INTEGRATION.md section 2)
 */
const IDENTITY_URL =
  process.env.IDENTITY_URL || 'http://localhost:4001';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor() {
    super({
      // -----------------------------------------------------------------------
      // 1. OÙ TROUVER LE JWT DANS LA REQUÊTE
      // -----------------------------------------------------------------------
      // On extrait le jeton depuis le header HTTP standard `Authorization: Bearer <token>`.
      // C'est la méthode la plus courante pour les API REST.
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),

      // -----------------------------------------------------------------------
      // 2. RÉCUPÉRATION DYNAMIQUE DE LA CLÉ PUBLIQUE DEPUIS LE JWKS
      // -----------------------------------------------------------------------
      // `passportJwtSecret` de la librairie `jwks-rsa` va :
      //   a) Télécharger les clés publiques depuis {IDENTITY_URL}/.well-known/jwks.json
      //   b) Les mettre en cache (10 requêtes max, 5 minutes de cache)
      //   c) Sélectionner automatiquement la bonne clé via le `kid` présent dans le header du JWT
      secretOrKeyProvider: passportJwtSecret({
        jwksUri: `${IDENTITY_URL}/.well-known/jwks.json`,
        cache: true,          // Cache les clés pour ne pas re-télécharger à chaque requête
        rateLimit: true,       // Limite les appels réseau vers le JWKS (protection anti-abus)
        jwksRequestsPerMinute: 10,
      }),

      // -----------------------------------------------------------------------
      // 3. VÉRIFICATION DE L'ISSUER (QUI A ÉMIS LE JETON ?)
      // -----------------------------------------------------------------------
      // Le claim `iss` du jeton DOIT correspondre exactement à l'URL d'identity.
      // Si quelqu'un essaie d'utiliser un jeton émis par un autre serveur, il sera rejeté.
      issuer: IDENTITY_URL,

      // -----------------------------------------------------------------------
      // 4. VÉRIFICATION DE L'AUDIENCE (À QUI LE JETON EST-IL DESTINÉ ?)
      // -----------------------------------------------------------------------
      // Le claim `aud` du jeton DOIT contenir `odc-campus`.
      // Cela empêche un jeton émis pour un autre système d'être utilisé ici.
      audience: 'odc-campus',

      // -----------------------------------------------------------------------
      // 5. ALGORITHME DE SIGNATURE AUTORISÉ
      // -----------------------------------------------------------------------
      // On n'accepte QUE RS256 (RSA + SHA-256), comme spécifié dans INTEGRATION.md.
      // Les algorithmes symétriques (HS256) ou autres sont refusés.
      algorithms: ['RS256'],

      // -----------------------------------------------------------------------
      // 6. EXPIRATION
      // -----------------------------------------------------------------------
      // `ignoreExpiration: false` = le jeton DOIT être valide temporellement.
      // Si le claim `exp` est dépassé, la requête sera refusée avec une 401 Unauthorized.
      ignoreExpiration: false,
    });
  }

  /**
   * Méthode appelée automatiquement par Passport APRÈS la vérification réussie du JWT.
   * Le paramètre `payload` contient les claims décodés du jeton (cf. INTEGRATION.md section 6).
   *
   * Ce qu'on retourne ici est injecté dans `req.user` et accessible dans tous les contrôleurs
   * et guards en aval via le décorateur `@Request()`.
   *
   * @param payload - Les claims du JWT décodé par passport-jwt
   * @returns L'objet utilisateur qui sera disponible dans `req.user`
   */
  validate(payload: Record<string, unknown>) {
    return {
      // Identifiant unique de l'utilisateur dans identity
      userId: payload.sub,

      // Informations d'identité
      email: payload.email,
      name: payload.name,

      // Identifiant et nom de l'ODC de rattachement
      tenantId: payload.tid,
      tenant: payload.tenant,

      // Statut d'appartenance : 'VISITOR' (en attente) ou 'ACADEMICIAN' (validé)
      membership: payload.membership,

      // Rôles attribués par l'administrateur dans la console identity
      // ATTENTION : ne jamais autoriser sur les noms de rôles, toujours sur les permissions (cf. section 7)
      roles: payload.roles ?? [],

      // Permissions effectives (ex: 'directory:read', 'attendance:write')
      // C'est SUR CE CHAMP qu'il faut baser les autorisations (cf. INTEGRATION.md section 7)
      perms: payload.perms ?? [],

      // Présent uniquement pour les super-admins (toutes les permissions)
      pfa: payload.pfa,

      // Identifiant de la session SSO (utile pour le back-channel logout)
      sessionId: payload.sid,
    };
  }
}
