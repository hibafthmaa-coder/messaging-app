import prisma from "../lib/prisma.js";

// Get logged-in user's profile
export const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        profileImage: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch profile",
    });
  }
};

// Update logged-in user's profile
export const updateProfile = async (req, res) => {
  try {
    const { username, bio, profileImage } = req.body;

    if (
      username !== undefined &&
      (typeof username !== "string" || !username.trim())
    ) {
      return res.status(400).json({
        message: "Username cannot be empty",
      });
    }

    if (bio !== undefined && typeof bio !== "string") {
      return res.status(400).json({
        message: "Bio must be text",
      });
    }

    if (
      profileImage !== undefined &&
      profileImage !== null &&
      typeof profileImage !== "string"
    ) {
      return res.status(400).json({
        message: "Profile image must be a URL",
      });
    }

    const data = {};

    if (username !== undefined) {
      data.username = username.trim();
    }

    if (bio !== undefined) {
      data.bio = bio;
    }

    if (profileImage !== undefined) {
      data.profileImage = profileImage;
    }

    const user = await prisma.user.update({
      where: { id: req.userId },
      data,
      select: {
        id: true,
        username: true,
        email: true,
        bio: true,
        profileImage: true,
      },
    });

    res.json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "Username already exists",
      });
    }

    res.status(500).json({
      message: "Could not update profile",
    });
  }
};

// Get all other registered users
export const getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        id: { not: req.userId },
      },
      select: {
        id: true,
        username: true,
        bio: true,
        profileImage: true,
      },
      orderBy: {
        username: "asc",
      },
    });

    res.json(users);
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch users",
    });
  }
};