import jwt from "jsonwebtoken";

/**
 * Authentication middleware
 * - Extracts the Bearer token from the `Authorization` header
 * - Verifies the token and attaches decoded payload to `req.user`
 * Note: keep role-based authorization checks inside route handlers
 */
const JWT_SECRET = process.env.JWT_SECRET || "mySuperSecretKey";

export const authMiddleware = (req, res, next) => {
  try {
    // Extract token from Authorization header: "Bearer <token>"
    const token = req.header("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return res.status(401).json({ message: "No token, authorization denied" });
    }

    // Verify token and attach user info
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      _id: decoded.id, // Map id to _id for consistency with Mongoose
      role: decoded.role,
      name: decoded.name,
      email: decoded.email
    };

    next();
  } catch (err) {
    console.error("Auth Middleware Error:", err.message);
    return res.status(401).json({ message: "Invalid token" });
  }
};

export default authMiddleware;
