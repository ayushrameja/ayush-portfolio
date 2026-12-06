import { heroMedia } from "./media";
import HeroReveal from "./HeroReveal";

/** Server half of the hero: checks which files exist, then renders the animated part. */
export default function Hero() {
  return <HeroReveal media={heroMedia()} />;
}
