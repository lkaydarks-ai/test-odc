import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards, Request } from '@nestjs/common';
import { MembersService } from './members.service';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { Request as ExpressRequest } from 'express';

/**
 * Contrôleur des membres.
 *
 * - `GET /members` : route publique, renvoie la liste des membres actifs.
 * - `POST /members` : création protégée, nécessite un JWT valide. L'`identityId`
 *   provient du claim `sub` du token et est injecté depuis `req.user.userId`.
 * - `PATCH /members/:id` & `DELETE /members/:id` : actions protégées, réservées
 *   aux administrateurs (ou aux utilisateurs disposant des permissions adéquates).
 */
@Controller('members')
export class MembersController {
  constructor(private readonly service: MembersService) {}

  // -----------------------------------
  // Public routes (Guest App)
  // -----------------------------------
  /**
   * Retourne tous les membres actifs, triés par nom de famille.
   * Cette route ne requiert aucun token – elle est utilisée par la Guest App.
   */
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // -----------------------------------
  // Protected routes (Back Office)
  // -----------------------------------
  /**
   * Crée un nouveau membre.
   * Le token JWT doit être présent et valide ; le guard `JwtAuthGuard`
   * assure l'authentification. L'`identityId` est extrait du token (claim `sub`).
   */
  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Request() req: ExpressRequest, @Body() dto: CreateMemberDto) {
    const identityId = (req as any).user?.userId; // `userId` correspond au claim `sub`
    return this.service.create(identityId, dto);
  }

  /**
   * Met à jour partiellement un membre existant.
   * Nécessite un JWT valide.
   */
  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@Param('id') id: string, @Body() dto: UpdateMemberDto) {
    return this.service.update(id, dto);
  }

  /**
   * Supprime un membre.
   * Nécessite un JWT valide.
   */
  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }
}
