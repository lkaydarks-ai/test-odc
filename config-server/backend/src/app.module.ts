/**
 * Module racine de l'application NestJS.
 * Il orchestre la connexion à la base de données MongoDB et enregistre
 * les modules métiers : Configurations, Uploads, Members et Auth.
 */

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // <-- NOUVEAU : pour charger le .env
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigurationsModule } from './configurations/configurations.module';
import { UploadsModule } from './uploads/uploads.module';
import { MembersModule } from './members/members.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    // -----------------------------------------------------------------------
    // 1. CHARGEMENT DES VARIABLES D'ENVIRONNEMENT (.env)
    // -----------------------------------------------------------------------
    // `isGlobal: true` rend les variables accessibles partout dans l'app
    // sans avoir à réimporter ConfigModule dans chaque module.
    // Le fichier .env doit être à la racine de config-server/backend/.
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // -----------------------------------------------------------------------
    // 2. CONNEXION MONGODB
    // -----------------------------------------------------------------------
    // Utilise MONGODB_URI depuis .env si disponible, sinon fallback local.
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/config-server',
    ),

    // -----------------------------------------------------------------------
    // 3. MODULES MÉTIERS
    // -----------------------------------------------------------------------
    ConfigurationsModule,   // Gestion des clés/valeurs (Server-Driven UI)
    UploadsModule,          // Upload et distribution de médias
    MembersModule,          // CRUD des membres du trombinoscope
    AuthModule,             // Authentification identity (JWT RS256 / JWKS)
  ],
})
export class AppModule {}