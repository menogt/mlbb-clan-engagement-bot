import type { MemberRole, RoastLevel } from "@prisma/client";

export type RegisterMemberInput = {
  groupId: string;
  platformMemberId: string;
  displayName: string;
  role?: MemberRole;
};

export type MemberActivityInput = {
  groupId: string;
  platformMemberId: string;
  messageText?: string;
  activeAt?: Date;
};

export type GetMemberByExternalIdInput = {
  groupId: string;
  platformMemberId: string;
};

export type SetMemberRoleInput = {
  memberId: string;
  role: MemberRole;
};

export type UpdateRoastLevelInput = {
  memberId: string;
  roastLevel: RoastLevel;
};
