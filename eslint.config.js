import next from "eslint-config-next/core-web-vitals";

const config = [
  ...next,
  {
    // The hero places its stills by hand (art direction, cover box, cut-out on video). They still
    // go through the image optimiser: the srcsets come from next/image's getImageProps.
    files: ["components/hero/**"],
    rules: { "@next/next/no-img-element": "off" },
  },
];

export default config;
