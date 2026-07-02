import React from "react";
import QuickTestSessionClient from "./QuickTestSessionClient";
import { getTestConcepts } from "@/app/actions/active-recall";

interface PageProps {
  searchParams: Promise<{ docId?: string; conceptId?: string }>;
}

export default async function QuickTestPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  
  // Get test concepts for this active recall session
  const res = await getTestConcepts(resolvedSearchParams.docId);

  return (
    <QuickTestSessionClient
      initialConcepts={res.concepts || []}
      docId={resolvedSearchParams.docId}
      conceptId={resolvedSearchParams.conceptId}
    />
  );
}
