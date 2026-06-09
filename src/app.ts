import express, { type ErrorRequestHandler, type Request } from "express";

import { testConsoleRouter } from "./adapters/testConsole/testConsole.controller";
import { whatsappWebhookRouter } from "./adapters/whatsapp/whatsappWebhook.routes";
import { env } from "./config/env";

export const app = express();

export type RawBodyRequest = Request & {
  rawBody?: Buffer;
};

app.disable("x-powered-by");

app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  const origin = request.headers.origin;
  const isLocalOrigin = Boolean(origin) &&
    (origin?.startsWith("http://localhost") || origin?.startsWith("http://127.0.0.1"));

  if (env.NODE_ENV !== "production" && origin && isLocalOrigin) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type, X-Hub-Signature-256");
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  }

  if (request.method === "OPTIONS") {
    response.status(204).send();
    return;
  }

  next();
});

app.use(
  express.json({
    limit: "256kb",
    verify: (request, _response, buffer) => {
      (request as RawBodyRequest).rawBody = Buffer.from(buffer);
    },
  }),
);

app.get("/", (_request, response) => {
  response.json({
    name: "MLBB Clan Engagement Bot",
    description: "Backend skeleton for a modular Mobile Legends clan engagement bot.",
    status: "ok",
  });
});

app.get("/health", (_request, response) => {
  response.json({
    status: "ok",
    service: "mlbb-clan-engagement-bot",
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

app.use("/test", testConsoleRouter);
app.use("/dev/test-console", testConsoleRouter);
app.use("/webhooks/whatsapp", whatsappWebhookRouter);

app.use((_request, response) => {
  response.status(404).json({
    error: "Not Found",
    message: "The requested route does not exist.",
  });
});

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error(error);

  response.status(500).json({
    error: "Internal Server Error",
    message: "Something went wrong while handling the request.",
  });
};

app.use(errorHandler);
