import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";
import { query } from "../db.js";
import { signToken, signRefreshToken } from "../middleware/auth.js";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().trim().min(1).max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const register = async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 12);

    const userResult = await query(
      `insert into app_users (email, password_hash, full_name)
       values ($1, $2, $3)
       returning id, email, full_name, created_at`,
      [data.email, passwordHash, data.fullName ?? null]
    );

    const user = userResult.rows[0];

    await query(
      `insert into user_roles (user_id, role)
       values ($1, 'user')
       on conflict do nothing`,
      [user.id]
    );

    const rolesResult = await query(
      `select role from user_roles where user_id = $1 order by role`,
      [user.id]
    );

    const token = signToken(user);
    const { rawToken, expiresAt } = await signRefreshToken(user.id);

    res.status(201).json({
      token,
      refreshToken: rawToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        roles: rolesResult.rows.map((row) => row.role),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const result = await query(
      `select id, email, full_name, password_hash
       from app_users
       where email = $1`,
      [data.email]
    );

    if (!result.rowCount) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(data.password, user.password_hash);

    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const rolesResult = await query(
      `select role from user_roles where user_id = $1 order by role`,
      [user.id]
    );

    const token = signToken(user);
    const { rawToken, expiresAt } = await signRefreshToken(user.id);

    res.json({
      token,
      refreshToken: rawToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        roles: rolesResult.rows.map((row) => row.role),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const [userResult, rolesResult] = await Promise.all([
      query(
        `select id, email, full_name, created_at
         from app_users
         where id = $1`,
        [req.user.id]
      ),
      query(
        `select role from user_roles where user_id = $1 order by role`,
        [req.user.id]
      ),
    ]);

    if (!userResult.rowCount) {
      return res.status(404).json({ error: "User not found" });
    }

    const user = userResult.rows[0];

    res.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        createdAt: user.created_at,
        roles: rolesResult.rows.map((row) => row.role),
      },
    });
  } catch (error) {
    next(error);
  }
};

const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: raw } = refreshSchema.parse(req.body);
    const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");

    const result = await query(
      `select * from refresh_tokens where token_hash = $1 and expires_at > now()`,
      [tokenHash]
    );

    if (!result.rowCount) {
      return res.status(401).json({ error: "Invalid or expired refresh token" });
    }

    const stored = result.rows[0];

    // Rotate: delete old token
    await query(`delete from refresh_tokens where id = $1`, [stored.id]);

    // Fetch user info
    const [userResult, rolesResult] = await Promise.all([
      query(`select id, email, full_name from app_users where id = $1`, [stored.user_id]),
      query(`select role from user_roles where user_id = $1 order by role`, [stored.user_id]),
    ]);

    if (!userResult.rowCount) {
      return res.status(401).json({ error: "User not found" });
    }

    const user = userResult.rows[0];
    const accessToken = signToken(user);
    const { rawToken, expiresAt } = await signRefreshToken(user.id);

    res.json({
      token: accessToken,
      refreshToken: rawToken,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        roles: rolesResult.rows.map((r) => r.role),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { refreshToken: raw } = z.object({ refreshToken: z.string().optional() }).parse(req.body);
    if (raw) {
      const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
      await query(`delete from refresh_tokens where token_hash = $1`, [tokenHash]);
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export const changePassword = async (req, res, next) => {
  try {
    const data = changePasswordSchema.parse(req.body);

    const result = await query(
      `select password_hash from app_users where id = $1`,
      [req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "User not found" });

    const valid = await bcrypt.compare(data.currentPassword, result.rows[0].password_hash);
    if (!valid) return res.status(401).json({ error: "Current password is incorrect" });

    const newHash = await bcrypt.hash(data.newPassword, 12);
    await query(`update app_users set password_hash = $1 where id = $2`, [newHash, req.user.id]);

    // Invalidate all refresh tokens for this user so every session must re-login
    await query(`delete from refresh_tokens where user_id = $1`, [req.user.id]);

    res.json({ message: "Password updated. Please log in again." });
  } catch (error) {
    next(error);
  }
};
