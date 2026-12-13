import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Continue as a guest if no token is provided.
    if (!authHeader) {
      req.user = null;
      return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();

    if (!token || !process.env.JWT_SECRET) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      !decoded ||
      typeof decoded.userId !== "string" ||
      !mongoose.Types.ObjectId.isValid(decoded.userId)
    ) {
      req.user = null;
      return next();
    }

    const user = await User.findById(decoded.userId).select("-password");

    req.user = user || null;

    return next();
  } catch (error) {
    // Invalid or expired optional tokens do not block public browsing.
    req.user = null;
    return next();
  }
};

export default optionalAuth;
