import { prisma } from "../../database/prisma";
import type { CreateGroupInput, GetGroupByExternalIdInput, GroupPurposeInput } from "./groups.types";

export const groupsService = {
  async createGroup(input: CreateGroupInput) {
    const platform = input.platform ?? "testConsole";

    return prisma.group.upsert({
      where: {
        platform_platformGroupId: {
          platform,
          platformGroupId: input.platformGroupId,
        },
      },
      create: {
        platform,
        platformGroupId: input.platformGroupId,
        name: input.name,
        purpose: input.purpose,
        botSetting: {
          create: {},
        },
      },
      update: {
        name: input.name,
        purpose: input.purpose,
      },
    });
  },

  async getGroupById(groupId: string) {
    return prisma.group.findUnique({
      where: {
        id: groupId,
      },
    });
  },

  async getGroupByExternalId(input: GetGroupByExternalIdInput) {
    return prisma.group.findUnique({
      where: {
        platform_platformGroupId: {
          platform: input.platform ?? "testConsole",
          platformGroupId: input.platformGroupId,
        },
      },
    });
  },

  async updateGroupPurpose(input: GroupPurposeInput) {
    return prisma.group.update({
      where: {
        id: input.groupId,
      },
      data: {
        purpose: input.purpose,
      },
    });
  },

  async getGroupPurpose(groupId: string) {
    const group = await prisma.group.findUnique({
      where: {
        id: groupId,
      },
      select: {
        purpose: true,
      },
    });

    return group?.purpose ?? null;
  },
};
