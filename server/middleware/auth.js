import jwt from "jsonwebtoken";
import { unauthorized } from "../errors.js";
import { jwtSecret } from "../jwtConfig.js";
import User from "../models/User.js";
import { isId } from "../routes/inputs.js";

export async function requireAuth(req, res, next) {
  const bearer = /^Bearer +(\S+)$/i.exec(req.get("Authorization") ?? "");
  if (!bearer) return unauthorized(res);

  let claims;
  try {
    claims = jwt.verify(bearer[1], jwtSecret, { algorithms: ["HS256"] });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return unauthorized(res);
    return next(error);
  }

  if (!isId(claims?.sub) || !Number.isFinite(claims.exp)) return unauthorized(res);

  try {
    const user = await User.findById(claims.sub);
    if (!user) return unauthorized(res);
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "You do not have permission to do this" });
    }
    next();
  };
}
