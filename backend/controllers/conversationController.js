import prisma from "../lib/prisma.js";

// Create a new conversation or reuse an existing one
export const createConversation = async (req, res) => {
  try {
    const otherUserId = Number(req.params.userId);
    const currentUserId = req.userId;

    if (!Number.isInteger(otherUserId) || otherUserId <= 0) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (otherUserId === currentUserId) {
      return res.status(400).json({
        message: "You cannot start a conversation with yourself",
      });
    }

    const otherUser = await prisma.user.findUnique({
      where: { id: otherUserId },
      select: { id: true, username: true, profileImage: true },
    });

    if (!otherUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Find a conversation containing both users
    const existingConversation = await prisma.conversation.findFirst({
      where: {
        AND: [
          { participants: { some: { userId: currentUserId } } },
          { participants: { some: { userId: otherUserId } } },
        ],
      },
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, username: true, profileImage: true },
            },
          },
        },
      },
    });

    if (existingConversation) {
      return res.json(existingConversation);
    }

    const conversation = await prisma.conversation.create({
      data: {
        participants: {
          create: [
            { userId: currentUserId },
            { userId: otherUserId },
          ],
        },
      },
      include: {
        participants: {
          include: {
            user: {
              select: { id: true, username: true, profileImage: true },
            },
          },
        },
      },
    });

    res.status(201).json(conversation);
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({ message: "Could not create conversation" });
  }
};

// Get all conversations belonging to the logged-in user
export const getConversations = async (req, res) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: {
        participants: {
          some: { userId: req.userId },
        },
      },
      include: {
        participants: {
          where: { userId: { not: req.userId } },
          include: {
            user: {
              select: { id: true, username: true, profileImage: true },
            },
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            sender: {
              select: { id: true, username: true },
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    res.json(conversations);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({ message: "Could not fetch conversations" });
  }
};

// Get messages from a conversation
export const getMessages = async (req, res) => {
  try {
    const conversationId = Number(req.params.conversationId);

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({ message: "Invalid conversation ID" });
    }

    const membership = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: req.userId,
          conversationId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        message: "You are not a participant in this conversation",
      });
    }

    const messages = await prisma.message.findMany({
      where: { conversationId },
      include: {
        sender: {
          select: { id: true, username: true, profileImage: true },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    res.json(messages);
  } catch (error) {
    console.error("Get messages error:", error);
    res.status(500).json({ message: "Could not fetch messages" });
  }
};

// Send a message
export const sendMessage = async (req, res) => {
  try {
    const conversationId = Number(req.params.conversationId);
    const { content } = req.body;

    if (!Number.isInteger(conversationId) || conversationId <= 0) {
      return res.status(400).json({ message: "Invalid conversation ID" });
    }

    if (typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    const membership = await prisma.conversationParticipant.findUnique({
      where: {
        userId_conversationId: {
          userId: req.userId,
          conversationId,
        },
      },
    });

    if (!membership) {
      return res.status(403).json({
        message: "You are not a participant in this conversation",
      });
    }

    const message = await prisma.$transaction(async (tx) => {
      const newMessage = await tx.message.create({
        data: {
          content: content.trim(),
          senderId: req.userId,
          conversationId,
        },
        include: {
          sender: {
            select: { id: true, username: true, profileImage: true },
          },
        },
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      });

      return newMessage;
    });

    res.status(201).json(message);
  } catch (error) {
    console.error("Send message error:", error);
    res.status(500).json({ message: "Could not send message" });
  }
};