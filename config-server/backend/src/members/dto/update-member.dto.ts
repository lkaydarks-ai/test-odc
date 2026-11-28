/**
 * DTO (Data Transfer Object) pour la mise à jour d'un membre.
 * 
 * Qu'est-ce que PartialType ?
 * PartialType prend toutes les propriétés de CreateMemberDto et les rend optionnelles.
 * Cela signifie que pour modifier un membre, le client (le front-end) n'a pas besoin de
 * renvoyer toutes les informations : il envoie uniquement les champs qu'il souhaite modifier
 * (par exemple seulement le rôle ou l'email).
 */
import { PartialType } from '@nestjs/mapped-types';
import { CreateMemberDto } from './create-member.dto';

export class UpdateMemberDto extends PartialType(CreateMemberDto) {}
