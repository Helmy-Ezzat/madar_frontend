import { Suspense } from "react";
import JobsList from "@/app/jobs/_components/JobsList";
import JobsListSkeleton from "@/app/jobs/_components/skeleton/JobsListSkeleton";

type Props = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    search?: string;
    location?: string;
    company?: string;
    specialization?: string;
    date_posted?: string;
    trust_source?: string | string[];
  }>;
};

export default async function JobsListSlot({ searchParams }: Props) {
  const { page, q, search, location, company, specialization, date_posted, trust_source } = await searchParams;

  return (
    <Suspense fallback={<JobsListSkeleton />}>
      <JobsList
        page={Number(page) || 1}
        q={q || search}
        location={location}
        company={company}
        specialization={specialization}
        date_posted={date_posted}
        trust_source={trust_source}
      />
    </Suspense>
  );
}
