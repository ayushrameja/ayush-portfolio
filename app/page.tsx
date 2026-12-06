import TopBar from "@/components/TopBar";
import Hero from "@/components/Hero";
import Log from "@/components/Log";
import CaseCards from "@/components/CaseCards";
import Spec from "@/components/Spec";
import { Contact, FieldTrip, Footer } from "@/components/Closing";

/** One logbook: the introduction, the entries, the cases, the spec sheet, an off-duty page, contact. */
export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <Hero />
        <Log />
        <CaseCards />
        <Spec />
        <FieldTrip />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
