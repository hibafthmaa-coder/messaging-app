import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
} from "../controllers/conversationController.js";

const router = express.Router();

router.use(authMiddleware);

router.get("/", getConversations);
router.post("/:userId", createConversation);

router.get("/:conversationId/messages", getMessages);
router.post("/:conversationId/messages", sendMessage);

export default router;