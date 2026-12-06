import Hero from "@/components/hero/Hero";
import Rail from "@/components/Rail";
import Footer from "@/components/Footer";
import Intro from "@/components/home/Intro";
import Figure from "@/components/home/Figure";
import Work from "@/components/home/Work";
import Career from "@/components/home/Career";
import Toolkit from "@/components/home/Toolkit";
import Contact from "@/components/home/Contact";

/**
 * Noise → signal, top to bottom. The hero is the overcast morning and the raw scatter; under it the
 * page runs like a pipeline (raw input → signal → trend → features → output) while the sky behind
 * it clears from overcast paper to open blue. Between stages, a band of dots resolves as you scroll.
 */
export default function Home() {
  const today = new Date();
  const now = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
  return (
    <>
      <main>
        <Hero />
        <div className="day">
          <Intro />
          <Figure n="02" shape="trend" from="Scatter" to="Fit" />
          <Work />
          <Career now={now} />
          <Figure n="03" shape="grid" from="Unstructured" to="Structured" className="h-[120px] md:h-[170px]" />
          <Toolkit />
          <Contact />
          <Footer year={today.getFullYear()} />
        </div>
      </main>
      <Rail />
    </>
  );
}
