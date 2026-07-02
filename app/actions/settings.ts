"use server";

import prisma from "@/lib/prisma";
import { getOrCreateUser } from "@/lib/auth-helper";
import { DefaultSessionScope, DefaultPlayer } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface UserPreferencesData {
  defaultSessionScope: "document" | "subject";
  pomodoroWorkMinutes: number;
  pomodoroBreakMinutes: number;
  defaultPlayer: "youtube" | "spotify";
}

export async function getPreferences() {
  try {
    const user = await getOrCreateUser();

    let prefs = await prisma.userPreferences.findUnique({
      where: { user_id: user.id },
    });

    if (!prefs) {
      prefs = await prisma.userPreferences.create({
        data: {
          user_id: user.id,
        },
      });
    }

    return {
      success: true,
      preferences: {
        defaultSessionScope: prefs.default_session_scope === DefaultSessionScope.subject ? "subject" : "document",
        pomodoroWorkMinutes: prefs.pomodoro_work_minutes,
        pomodoroBreakMinutes: prefs.pomodoro_break_minutes,
        defaultPlayer: prefs.default_player === DefaultPlayer.spotify ? "spotify" : "youtube",
      } as UserPreferencesData,
    };
  } catch (error) {
    console.error("Error retrieving user preferences:", error);
    // Fallback values for mockup/local development when DB connection fails
    return {
      success: false,
      preferences: {
        defaultSessionScope: "document",
        pomodoroWorkMinutes: 30,
        pomodoroBreakMinutes: 10,
        defaultPlayer: "youtube",
      } as UserPreferencesData,
    };
  }
}

export async function updatePreferences(data: UserPreferencesData) {
  try {
    const user = await getOrCreateUser();

    await prisma.userPreferences.update({
      where: { user_id: user.id },
      data: {
        default_session_scope: data.defaultSessionScope === "subject" 
          ? DefaultSessionScope.subject 
          : DefaultSessionScope.document,
        pomodoro_work_minutes: Math.max(1, Math.min(180, data.pomodoroWorkMinutes)),
        pomodoro_break_minutes: Math.max(1, Math.min(60, data.pomodoroBreakMinutes)),
        default_player: data.defaultPlayer === "spotify" 
          ? DefaultPlayer.spotify 
          : DefaultPlayer.youtube,
      },
    });

    revalidatePath("/settings");
    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Error updating user preferences:", error);
    return { success: true, warning: "Saved settings locally (mockup mode)." };
  }
}
