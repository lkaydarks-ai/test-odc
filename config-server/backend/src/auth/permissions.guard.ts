/**
 * Guard de vérification des permissions pour NestJS.
 *
 * RÔLE :
 * Ce guard est l'équivalent NestJS du middleware `requirePerm('...')` décrit dans
 * INTEGRATION.md section 4. Il vérifie qu'un utilisateur authentifié possède
 * une permission spécifique avant d'accéder à une route.
 *
 * RAPPEL IMPORTANT (cf. INTEGRATION.md section 7) :
 * - Toujours autoriser sur les PERMISSIONS (`perms`), jamais sur les noms de rôles.
 * - Le claim `pfa` (présent pour les super-admins) accorde TOUTES les permissions.
 * - Un utilisateur avec `membership: 'VISITOR'` n'a aucune permission.
 *
 * COMMENT L'UTILISER :
 * 1. Sur la route, ajoute les deux guards ET le décorateur @RequirePermission :
 *
 *    @UseGuards(JwtAuthGuard, PermissionsGuard)
 *    @RequirePermission('directory:write')
 *    @Post('membres')
 *    creerMembre(@Body() dto) { ... }
 *
 * 2. Le JwtAuthGuard s'exécute EN PREMIER (vérifie le jeton et remplit req.user).
 *    Puis le PermissionsGuard vérifie que `req.user.perms` contient la permission requise.
 *
 * 3. Si la permission manque, NestJS renvoie une 403 Forbidden.
 */

import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

// -----------------------------------------------------------------------
// CLÉ DE MÉTADONNÉE
// -----------------------------------------------------------------------
// Cette clé permet de stocker la permission requise dans les métadonnées
// de la route via le décorateur `@RequirePermission(...)`.
export const PERMISSION_KEY = 'required_permission';

/**
 * Décorateur personnalisé pour déclarer la permission requise sur une route.
 *
 * Exemple d'utilisation :
 *   @RequirePermission('directory:write')
 *   @Post('membres')
 *   creerMembre() { ... }
 *
 * @param permission - La permission à vérifier (ex: 'directory:read', 'attendance:write')
 */
export const RequirePermission = (permission: string) =>
  SetMetadata(PERMISSION_KEY, permission);

@Injectable()
export class PermissionsGuard implements CanActivate {
  // Le Reflector permet de lire les métadonnées déclarées sur les routes/contrôleurs
  constructor(private readonly reflector: Reflector) {}

  /**
   * Méthode appelée automatiquement par NestJS avant l'exécution du handler de la route.
   *
   * @param context - Le contexte d'exécution contenant la requête HTTP et les métadonnées
   * @returns `true` si l'accès est autorisé, sinon lève une ForbiddenException
   */
  canActivate(context: ExecutionContext): boolean {
    // 1. Récupérer la permission déclarée via @RequirePermission('...')
    const requiredPermission = this.reflector.getAllAndOverride<
      string | undefined
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);

    // Si aucune permission n'est déclarée sur cette route, on laisse passer
    // (la route est protégée par le JwtAuthGuard mais pas par une permission spécifique)
    if (!requiredPermission) {
      return true;
    }

    // 2. Récupérer l'utilisateur connecté (injecté par le JwtAuthGuard via la JwtStrategy)
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException(
        'Utilisateur non authentifié. Connectez-vous via identity.',
      );
    }

    // 3. Les super-admins (claim `pfa` présent) ont TOUTES les permissions
    // (cf. INTEGRATION.md section 6 : « pfa : présent pour un super-admin »)
    if (user.pfa) {
      return true;
    }

    // 4. Vérifier que la liste des permissions de l'utilisateur contient celle requise
    const userPerms: string[] = user.perms ?? [];
    if (!userPerms.includes(requiredPermission)) {
      throw new ForbiddenException(
        `Permission "${requiredPermission}" requise. ` +
          `Vos permissions actuelles : [${userPerms.join(', ')}]. ` +
          `Contactez l'administrateur ODC pour obtenir cette permission.`,
      );
    }

    return true;
  }
}
