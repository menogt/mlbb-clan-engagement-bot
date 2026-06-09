import type { SupportedPlatform } from "../commands/commands.types";

export type CreateGroupInput = {
  platform?: SupportedPlatform;
  platformGroupId: string;
  name: string;
  purpose?: string;
};

export type GetGroupByExternalIdInput = {
  platform?: SupportedPlatform;
  platformGroupId: string;
};

export type GroupPurposeInput = {
  groupId: string;
  purpose: string;
};

export type GroupSettingsInput = {
  groupId: string;
};
