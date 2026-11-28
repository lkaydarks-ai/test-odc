/**
 * Guard d'authentification JWT pour NestJS.
 *
 * RÔLE :
 * Ce guard est l'équivalent NestJS du middleware `requireSession` décrit dans
 * INTEGRATION.md section 4. Il protège les routes en vérifiant que la requête
 * contient un JWT valide (signé par identity, non expiré, bonne audience).
 *
 * COMMENT L'UTILISER :
 * Ajoute le décorateur `@UseGuards(JwtAuthGuard)` sur un contrôleur ou une route :
 *
 *   @UseGuards(JwtAuthGuard)
 *   @Get('ma-route-protegee')
 *   maRoute(@Request() req) {
 *     // req.user contient les infos de l'utilisateur connecté
 *     return req.user;
 *   }
 *
 * Si le jeton est absent, invalide ou expiré, NestJS renvoie automatiquement
 * une réponse 401 Unauthorized.
 */

import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
