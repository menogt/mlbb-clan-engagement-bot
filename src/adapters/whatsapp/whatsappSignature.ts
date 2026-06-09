import crypto from "node:crypto";

const SIGNATURE_PREFIX = "sha256=";

export const createWhatsAppSignature = (rawBody: string | Buffer, appSecret: string): string => {
  const digest = crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");

  return `${SIGNATURE_PREFIX}${digest}`;
};

export const verifyWhatsAppSignature = (
  rawBody: string | Buffer,
  signatureHeader: string | string[] | undefined,
  appSecret?: string,
): boolean => {
  if (!appSecret) {
    return true;
  }

  const header = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;

  if (!header?.startsWith(SIGNATURE_PREFIX)) {
    return false;
  }

  const expected = createWhatsAppSignature(rawBody, appSecret);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(header);

  return expectedBuffer.length === actualBuffer.length && crypto.timingSafeEqual(expectedBuffer, actualBuffer);
};
