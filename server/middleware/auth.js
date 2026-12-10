// "Middleware" is a function that runs BEFORE a route.
// These two decide whether the visitor is allowed to continue.

const jwt = require("jsonwebtoken");
const db = require("../db");

const COOKIE_NAME = "stylehub-token";

// 1. loginRequired: the visitor must send a valid login token.
//    It comes in an HttpOnly cookie (set at login). A header "Authorization: Bearer <token>"
//    is still accepted for tools like Postman.
async function loginRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = req.cookies?.[COOKIE_NAME] || header.replace("Bearer ", "");

  if (!token) {
    return res.status(401).json({ message: "Please log in first" });
  }

  let user;
  try {
    // If the token is fake or expired, verify() throws an error.
    user = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  // An admin may have deactivated this account after the token was made.
  const [rows] = await db.query("SELECT status FROM users WHERE id = ?", [user.id]);
  if (rows[0]?.status === "inactive") {
    return res.status(401).json({ message: "This account has been deactivated" });
  }

  req.user = user; // { id, role } -- now available inside the route
  next();          // go on to the route
}

// 2. adminOnly: use AFTER loginRequired. Only admins may continue.
function adminOnly(req, res, next) {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admins only" });
  }
  next();
}

module.exports = { loginRequired, adminOnly, COOKIE_NAME };
