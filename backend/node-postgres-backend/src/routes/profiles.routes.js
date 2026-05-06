import { Router } from "express";
import { z } from "zod";
import { query } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().trim().min(1).max(120).optional(),
  avatarUrl: z.string().url().optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  country: z.string().trim().max(100).optional().nullable(),
});

router.use(requireAuth);

// GET /api/profile — return the authenticated user's profile
router.get("/", async (req, res, next) => {
  try {
    const [userResult, profileResult] = await Promise.all([
      query(`select id, email, full_name, created_at from app_users where id = $1`, [req.user.id]),
      query(`select avatar_url, phone, address, city, country from profiles where id = $1`, [req.user.id]),
    ]);

    if (!userResult.rowCount) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = userResult.rows[0];
    const profile = profileResult.rows[0] ?? {};

    res.json({
      profile: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        createdAt: user.created_at,
        avatarUrl: profile.avatar_url ?? null,
        phone: profile.phone ?? null,
        address: profile.address ?? null,
        city: profile.city ?? null,
        country: profile.country ?? null,
      },
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/profile — update fullName (app_users) and/or profile fields (profiles)
router.patch("/", async (req, res, next) => {
  try {
    const data = updateProfileSchema.parse(req.body);

    // Update full_name on app_users if provided
    if (data.fullName !== undefined) {
      await query(`update app_users set full_name = $1 where id = $2`, [data.fullName, req.user.id]);
    }

    // Upsert profile row
    const { avatarUrl, phone, address, city, country } = data;
    if ([avatarUrl, phone, address, city, country].some((v) => v !== undefined)) {
      await query(
        `insert into profiles (id, avatar_url, phone, address, city, country)
         values ($1, $2, $3, $4, $5, $6)
         on conflict (id) do update set
           avatar_url = coalesce(excluded.avatar_url, profiles.avatar_url),
           phone      = coalesce(excluded.phone,      profiles.phone),
           address    = coalesce(excluded.address,    profiles.address),
           city       = coalesce(excluded.city,       profiles.city),
           country    = coalesce(excluded.country,    profiles.country)`,
        [
          req.user.id,
          avatarUrl ?? null,
          phone ?? null,
          address ?? null,
          city ?? null,
          country ?? null,
        ]
      );
    }

    // Return the fresh profile
    const [userResult, profileResult] = await Promise.all([
      query(`select id, email, full_name, created_at from app_users where id = $1`, [req.user.id]),
      query(`select avatar_url, phone, address, city, country from profiles where id = $1`, [req.user.id]),
    ]);

    const user = userResult.rows[0];
    const profile = profileResult.rows[0] ?? {};

    res.json({
      profile: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        createdAt: user.created_at,
        avatarUrl: profile.avatar_url ?? null,
        phone: profile.phone ?? null,
        address: profile.address ?? null,
        city: profile.city ?? null,
        country: profile.country ?? null,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
