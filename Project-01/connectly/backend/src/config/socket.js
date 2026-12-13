import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

import User from "../models/User.js";

let io;

export const initializeSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authenticate every socket connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error("Authentication token is required."));
      }

      if (!process.env.JWT_SECRET) {
        return next(new Error("Authentication service is not configured."));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (
        !decoded ||
        typeof decoded.userId !== "string" ||
        !mongoose.Types.ObjectId.isValid(decoded.userId)
      ) {
        return next(new Error("Invalid authentication token."));
      }

      const user = await User.findById(decoded.userId).select("-password");

      if (!user) {
        return next(new Error("User no longer exists."));
      }

      // Attach authenticated user to socket
      socket.user = user;

      next();
    } catch (error) {
      console.error("Socket authentication failed:", error.message);

      next(new Error("Invalid or expired authentication token."));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();

    // Join the user's private room
    socket.join(`user:${userId}`);

    console.log(
      `Socket connected: ${socket.id} | User: ${socket.user.username}`,
    );

    socket.on("disconnect", (reason) => {
      console.log(`Socket disconnected: ${socket.id} | Reason: ${reason}`);
    });
  });

  return io;
};

// Access Socket.IO instance from controllers
export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO has not been initialized.");
  }

  return io;
};

// Send a real-time event to a specific user's connected devices
export const emitToUser = (userId, event, payload = {}) => {
  if (!userId) return;

  getIO().to(`user:${userId.toString()}`).emit(event, payload);
};
