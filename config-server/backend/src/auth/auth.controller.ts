/**
 * Contrôleur d'authentification pour le service ODC Campus.
 *
 * RÔLE :
 * Expose les routes liées à l'identité de l'utilisateur connecté.
 * Équivalent NestJS de la route `GET /auth/me` décrite dans INTEGRATION.md section 3.
 *
 * RAPPELS (cf. INTEGRATION.md section 7) :
 * - Le navigateur ne voit JAMAIS les jetons : il n'a qu'un cookie de session.
 * - Un utilisateur avec `membership: 'VISITOR'` est en attente de validation.
 *   Le front-end doit afficher « Compte en attente de validation » au lieu d'une erreur.
 */

import { Controller, Get, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';

@Controller('auth')
export class AuthController {
  /**
   * GET /auth/me
   *
   * Renvoie les informations de l'utilisateur actuellement connecté.
   * Cette route est protégée par le JwtAuthGuard : si le jeton est absent
   * ou invalide, NestJS renvoie automatiquement une 401 Unauthorized.
   *
   * Les informations renvoyées proviennent du JWT décodé par la JwtStrategy
   * et sont disponibles dans `req.user`.
   *
   * Exemple de réponse :
   * {
   *   "userId": "abc123",
   *   "email": "jean.dupont@odc.campus",
   *   "name": "Jean Dupont",
   *   "tenantId": "odc-dakar",
   *   "tenant": "ODC Dakar",
   *   "membership": "ACADEMICIAN",
   *   "roles": ["formateur"],
   *   "perms": ["directory:read", "directory:write"],
   *   "pfa": undefined,
   *   "sessionId": "sess_xyz"
   * }
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@Request() req: { user: Record<string, unknown> }) {
    return req.user;
  }
}
