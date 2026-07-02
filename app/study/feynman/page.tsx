import React from "react";
import FeynmanSessionClient from "./FeynmanSessionClient";
import { getTestConcepts } from "@/app/actions/active-recall";

interface PageProps {
  searchParams: Promise<{ docId?: string; conceptId?: string }>;
}

export default async function FeynmanPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  
  // Get test concepts for this active recall session
  const res = await getTestConcepts(resolvedSearchParams.docId);

  return (
    <FeynmanSessionClient
      initialConcepts={res.concepts || []}
      docId={resolvedSearchParams.docId}
      conceptId={resolvedSearchParams.conceptId}
    />
  );
}
