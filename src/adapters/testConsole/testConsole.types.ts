export type TestConsoleMessageRequest = {
  groupExternalId?: string;
  groupName?: string;
  senderExternalId?: string;
  senderName?: string;
  message?: string;
  timestamp?: string;
};

export type LegacyTestConsoleMessageRequest = {
  groupId?: string;
  senderId?: string;
  senderName?: string;
  text?: string;
};

export type TestConsoleGroupRequest = {
  groupExternalId?: string;
  groupName?: string;
  purpose?: string;
};
