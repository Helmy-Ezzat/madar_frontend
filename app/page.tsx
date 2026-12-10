export const dynamic = 'force-dynamic';

import { Suspense } from "react";
import Hero from "@/components/Hero";
import StatsStrip from "@/components/home/StatsStrip";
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
         <Suspense fallback={<StatsStripSkeleton />}>
            <StatsStrip />
         </Suspense>
         <Suspense fallback={<LatestJobsSkeleton />}>
            <LatestJobs />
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
