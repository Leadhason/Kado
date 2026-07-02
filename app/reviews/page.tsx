import React from "react";
import ReviewsClient from "./ReviewsClient";
import { getReviewsData } from "@/app/actions/reviews";

export default async function ReviewsPage() {
  const initialData = await getReviewsData();

  return (
    <ReviewsClient
      initialSubjects={initialData.subjects || []}
      initialDueConcepts={initialData.dueConcepts || []}
      initialRecentResults={initialData.recentResults || []}
    />
  );
}
