export const dynamic = 'force-dynamic';

import { Suspense } from "react";
import Hero from "@/components/Hero";
import StatsStrip from "@/components/home/StatsStrip";
import JobsMapSection, { JobsMapSkeleton } from "@/components/home/JobsMapSection";
import LatestJobs from "@/components/home/LatestJobs";
import BrowseSections from "@/components/home/BrowseSections";
import WhyMadar from "@/components/home/WhyMadar";
import VideoSpot from "@/components/home/VideoSpot";
import CtaSection from "@/components/home/CtaSection";
import FaqSection from "@/components/home/FaqSection";
import ContactSection from "@/components/home/ContactSection";
import OfficesSection from "@/components/OfficesSection";
import StatsStripSkeleton from "@/components/home/skeleton/StatsStripSkeleton";
import LatestJobsSkeleton from "@/components/home/skeleton/LatestJobsSkeleton";
import BrowseSectionsSkeleton from "@/components/home/skeleton/BrowseSectionsSkeleton";
import OfficesSectionSkeleton from "@/components/home/skeleton/OfficesSectionSkeleton";

export default function Home() {
   return (
      <>
         <Hero />
         <section className="py-8 px-4 bg-primary-tint border-y border-border-light" aria-labelledby="home-stats-heading">
            <h2 id="home-stats-heading" className="mb-4 text-center text-xl font-bold text-text-main md:mb-5 md:text-2xl">مدار بالأرقام</h2>
            <Suspense fallback={<StatsStripSkeleton />}>
               <StatsStrip />
            </Suspense>
         </section>
         <Suspense fallback={<LatestJobsSkeleton />}>
            <LatestJobs />
         </Suspense>
         <Suspense fallback={<JobsMapSkeleton />}>
            <JobsMapSection />
         </Suspense>
         <Suspense fallback={<BrowseSectionsSkeleton />}>
            <BrowseSections />
         </Suspense>
         <VideoSpot />
         <WhyMadar />
         <Suspense fallback={<OfficesSectionSkeleton />}>
            <OfficesSection />
         </Suspense>
         <FaqSection />
         <ContactSection />
         <CtaSection />
      </>
   );
}
