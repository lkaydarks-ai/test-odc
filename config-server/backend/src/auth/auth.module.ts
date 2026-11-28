/**
 * Module d'authentification ODC Campus (Identity / OpenID Connect).
 *
 * RÔLE :
 * Ce module regroupe toute la logique d'authentification du service :
 * - La stratégie JWT (vérification des jetons via le JWKS d'identity)
 * - Le guard d'authentification (protection des routes)
 * - Le guard de permissions (autorisation fine sur les `perms`)
 * - Le contrôleur Auth (route GET /auth/me)
 *
 * COMMENT L'UTILISER :
 * 1. Importe ce module dans le `AppModule` principal :
 *
 *    import { AuthModule } from './auth/auth.module.js';
 *
 *    @Module({
 *      imports: [AuthModule, ...],
 *    })
 *    export class AppModule {}
 *
 * 2. Les guards sont ensuite utilisables directement dans n'importe quel contrôleur :
 *
 *    import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
 *    import { PermissionsGuard, RequirePermission } from './auth/permissions.guard.js';
 *
 *    @UseGuards(JwtAuthGuard, PermissionsGuard)
 *    @RequirePermission('directory:read')
 *    @Get('membres')
 *    listerMembres() { ... }
 */

import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './jwt.strategy.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { PermissionsGuard } from './permissions.guard.js';
import { AuthController } from './auth.controller.js';

@Module({
  // PassportModule est requis par @nestjs/passport pour enregistrer les stratégies
  imports: [PassportModule],

  // On déclare la stratégie et les guards comme providers pour que NestJS puisse les injecter
  providers: [JwtStrategy, JwtAuthGuard, PermissionsGuard],

  // Le contrôleur Auth expose la route GET /auth/me
  controllers: [AuthController],

  // On exporte les guards pour qu'ils soient utilisables dans les autres modules de l'application
  exports: [JwtAuthGuard, PermissionsGuard],
})
export class AuthModule {}
