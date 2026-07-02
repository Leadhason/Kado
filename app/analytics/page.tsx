import React from "react";
import AnalyticsClient from "./AnalyticsClient";
import { getAnalyticsData } from "@/app/actions/analytics";

export default async function AnalyticsPage() {
  const initialData = await getAnalyticsData();

  return (
    <AnalyticsClient
      initialStats={initialData.stats}
      initialTrend={initialData.trend}
      initialStrength={initialData.strength}
      initialSubjectMastery={initialData.subjectMastery}
      initialSessions={initialData.sessions}
    />
  );
}
