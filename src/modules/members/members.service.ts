import { MemberStatus } from "@prisma/client";

import { prisma } from "../../database/prisma";
import type {
  GetMemberByExternalIdInput,
  MemberActivityInput,
  RegisterMemberInput,
  SetMemberRoleInput,
  UpdateRoastLevelInput,
} from "./members.types";

export const membersService = {
  async registerMember(input: RegisterMemberInput) {
    return prisma.member.upsert({
      where: {
        groupId_platformMemberId: {
          groupId: input.groupId,
          platformMemberId: input.platformMemberId,
        },
      },
      create: {
        groupId: input.groupId,
        platformMemberId: input.platformMemberId,
        displayName: input.displayName,
        role: input.role,
      },
      update: {
        displayName: input.displayName,
        role: input.role,
      },
    });
  },

  async getMemberById(memberId: string) {
    return prisma.member.findUnique({
      where: {
        id: memberId,
      },
    });
  },

  async getMemberByExternalId(input: GetMemberByExternalIdInput) {
    return prisma.member.findUnique({
      where: {
        groupId_platformMemberId: {
          groupId: input.groupId,
          platformMemberId: input.platformMemberId,
        },
      },
    });
  },

  async listMembersByGroup(groupId: string) {
    return prisma.member.findMany({
      where: {
        groupId,
      },
      orderBy: {
        displayName: "asc",
      },
    });
  },

  async updateMemberLastActive(input: MemberActivityInput) {
    return prisma.member.update({
      where: {
        groupId_platformMemberId: {
          groupId: input.groupId,
          platformMemberId: input.platformMemberId,
        },
      },
      data: {
        lastActiveAt: input.activeAt ?? new Date(),
        status: MemberStatus.ACTIVE,
      },
    });
  },

  async incrementMemberMessageCount(input: MemberActivityInput) {
    return prisma.member.update({
      where: {
        groupId_platformMemberId: {
          groupId: input.groupId,
          platformMemberId: input.platformMemberId,
        },
      },
      data: {
        totalMessages: {
          increment: 1,
        },
      },
    });
  },

  async recordMessageActivity(input: MemberActivityInput) {
    return prisma.member.update({
      where: {
        groupId_platformMemberId: {
          groupId: input.groupId,
          platformMemberId: input.platformMemberId,
        },
      },
      data: {
        lastActiveAt: input.activeAt ?? new Date(),
        status: MemberStatus.ACTIVE,
        totalMessages: {
          increment: 1,
        },
      },
    });
  },

  async setMemberRole(input: SetMemberRoleInput) {
    return prisma.member.update({
      where: {
        id: input.memberId,
      },
      data: {
        role: input.role,
      },
    });
  },

  async updateRoastLevel(input: UpdateRoastLevelInput) {
    return prisma.member.update({
      where: {
        id: input.memberId,
      },
      data: {
        roastLevel: input.roastLevel,
      },
    });
  },
};
