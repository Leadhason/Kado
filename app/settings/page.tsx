import React from "react";
import SettingsClient from "./SettingsClient";
import { getPreferences } from "@/app/actions/settings";

export default async function SettingsPage() {
  const data = await getPreferences();

  return (
    <SettingsClient initialPreferences={data.preferences} />
  );
}
