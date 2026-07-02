import React from "react";
import SubjectsClient from "./SubjectsClient";
import { getSubjectsList } from "@/app/actions/subject";

export default async function SubjectsPage() {
  const initialData = await getSubjectsList();

  return (
    <SubjectsClient 
      initialSubjects={initialData.subjects || []} 
      initialContinueSubject={initialData.continueSubject}
    />
  );
}
