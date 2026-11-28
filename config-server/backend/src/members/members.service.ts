import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Member, MemberDocument } from './schemas/member.schemas';
import { CreateMemberDto } from './dto/create-member.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class MembersService {
  constructor(
    @InjectModel(Member.name) private readonly memberModel: Model<MemberDocument>,
  ) {}

  // Crée un nouveau membre – l'identité provient du token JWT (identityId)
  // Le DTO ne contient plus d'email ; il faut ajouter l'identityId au document.
  async create(identityId: string, dto: CreateMemberDto) {
    try {
      // Fusionne les données du corps de la requête avec l'identifiant d'identité.
      return await this.memberModel.create({ ...dto, identityId });
    } catch (error: any) {
      if (error?.code === 11000) {
        // Si le champ "identityId" viole l'unicité, on renvoie une ConflictException.
        throw new ConflictException('Un membre avec cet identityId existe déjà.');
      }
      throw error;
    }
  }

  // Récupérer tous les membres actifs – méthode publique pour la Guest App
  async findAll() {
    // Filtre uniquement les membres actifs et trie par nom de famille.
    return this.memberModel.find({ isActive: true }).sort({ lastName: 1 }).lean().exec();
  }
  
  /**
   * Mettre à jour un membre existant.
   * - findByIdAndUpdate cherche le document par son _id MongoDB et applique les modifications.
   * - L'option { new: true } indique à Mongoose de renvoyer le document mis à jour (et non l'ancien).
   * - Si le membre n'existe pas en base, on lève une NotFoundException (code HTTP 404).
   */
  async update(id: string, dto: UpdateMemberDto) {
    const updated = await this.memberModel
      .findByIdAndUpdate(id, dto, { new: true })
      .exec();

    if (!updated) {
      throw new NotFoundException(`Le membre avec l'identifiant "${id}" n'existe pas.`);
    }

    return updated;
  }

  /**
   * Supprimer définitivement un membre par son identifiant MongoDB.
   * - findByIdAndDelete supprime le document correspondant.
   * - Si le membre n'existe pas, on lève une NotFoundException (code HTTP 404).
   */
  async remove(id: string) {
    const deleted = await this.memberModel.findByIdAndDelete(id).exec();

    if (!deleted) {
      throw new NotFoundException(`Le membre avec l'identifiant "${id}" n'existe pas.`);
    }

    return { message: 'Membre supprimé avec succès.', id };
  }
}