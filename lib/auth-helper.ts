import { currentUser } from "@clerk/nextjs/server";
import prisma from "./prisma";

export interface UserSession {
  id: string;
  email: string;
  name: string;
}

export async function getAuthUser(): Promise<UserSession> {
  // Check if Clerk is configured
  if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY) {
    try {
      const user = await currentUser();
      if (user) {
        return {
          id: user.id,
          email: user.emailAddresses[0]?.emailAddress || "",
          name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "User",
        };
      }
    } catch (e) {
      console.warn("Clerk fetch failed, falling back to dummy user", e);
    }
  }

  // Fallback for local development/testing without Clerk config
  return {
    id: "user_dummy",
    email: "dummy@example.com",
    name: "Alex Learner",
  };
}

export async function getOrCreateUser() {
  const authUser = await getAuthUser();
  
  try {
    let dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
    });
    
    if (!dbUser) {
      dbUser = await prisma.user.create({
        data: {
          id: authUser.id,
          email: authUser.email,
          name: authUser.name,
        },
      });
      
      // Also initialize user preferences
      await prisma.userPreferences.create({
        data: {
          user_id: authUser.id,
        },
      });
    }
    return dbUser;
  } catch (error) {
    console.error("Database query failed in getOrCreateUser:", error);
    return {
      id: authUser.id,
      email: authUser.email,
      name: authUser.name,
      created_at: new Date(),
    };
  }
}
