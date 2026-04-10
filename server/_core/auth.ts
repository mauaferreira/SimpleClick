import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

export function registerAuthRoutes(app: Express) {
  app.post("/api/login", async (req: Request, res: Response) => {
    try {
      const openId = "admin";
      
      await db.upsertUser({
        openId: openId,
        name: "Admin",
        email: "admin@local.dev",
        loginMethod: "local",
        lastSignedIn: new Date(),
        role: "admin",
      });

      const sessionToken = await sdk.createSessionToken(openId, {
        name: "Admin",
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.status(200).json({ success: true, redirect: "/" });
    } catch (error) {
      console.error("[Login] Local login failed", error);
      res.status(500).json({ error: "Local login failed" });
    }
  });
}
