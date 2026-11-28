// DTO de création d'un membre – l'email vient du service Identity, il n'est donc pas présent dans le corps de la requête.
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateMemberDto {
  @IsString()
  @IsNotEmpty({ message: 'Le prénom est obligatoire' })
  firstName: string;

  @IsString()
  @IsNotEmpty({ message: 'Le nom est obligatoire' })
  lastName: string;

  @IsString()
  @IsNotEmpty({ message: 'Le rôle est obligatoire' })
  role: string;

  @IsString()
  @IsNotEmpty({ message: 'La promotion est obligatoire' })
  promo: string;

  // L'URL de l'image est optionnelle (si on ajoute la personne avant sa photo)
  @IsString()
  @IsOptional()
  avatarUrl?: string;
}