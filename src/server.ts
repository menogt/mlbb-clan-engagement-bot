import { app } from "./app";
import { env } from "./config/env";
import { prisma } from "./database/prisma";
import { getWhatsAppConfig } from "./adapters/whatsapp/whatsapp.config";

const startServer = async () => {
  await prisma.$connect();

  const whatsappConfig = getWhatsAppConfig();
  const server = app.listen(env.PORT, () => {
    console.log("MLBB Clan Engagement Bot backend started.");
    console.log(`Port: ${env.PORT}`);
    console.log(`Environment: ${env.NODE_ENV}`);
    console.log(`Database: connected`);
    console.log(`AI provider: ${env.AI_PROVIDER} (${env.AI_ENABLED ? "enabled" : "disabled"})`);
    console.log(`WhatsApp: ${whatsappConfig.enabled ? "enabled" : "disabled"}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`${signal} received. Closing server.`);

    server.close(async () => {
      await prisma.$disconnect();
      console.log("Server closed and database disconnected.");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });

  return server;
};

startServer().catch(async (error) => {
  console.error("Failed to start server.");
  console.error(error instanceof Error ? error.message : error);
  await prisma.$disconnect();
  process.exit(1);
});
