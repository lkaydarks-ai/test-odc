import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type MemberDocument = HydratedDocument<Member>;

@Schema({ timestamps: true })
export class Member {
  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, trim: true })
  role: string; // ex: "Apprenant", "Encadrant", "Coach"

  @Prop({ required: true, trim: true })
  promo: string; // ex: "DevOps 2026"

  // L'URL de la photo qui vient de ton endpoint /uploads
  @Prop({ required: false, trim: true })
  avatarUrl?: string;

  // Identifiant unique provenant du service Identity (claim `sub` du JWT)
  @Prop({ required: true, unique: true, index: true, trim: true })
  identityId: string;

  @Prop({ default: true })
  isActive: boolean;
}

export const MemberSchema = SchemaFactory.createForClass(Member);