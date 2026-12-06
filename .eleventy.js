import pluginRss from "@11ty/eleventy-plugin-rss";
import markdownItFootnote from "markdown-it-footnote";
import markdownItAnchor from "markdown-it-anchor";
import markdownItTableOfContents from "markdown-it-table-of-contents";
import htmlmin from "html-minifier-next";
import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import EleventyPluginOgImage from "eleventy-plugin-og-image";
import { readFileSync } from "fs";
import sharp from "sharp";
import path from "node:path";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import namedCodeBlocks from "markdown-it-named-code-blocks";
import markdownIt from "markdown-it";

export default function (eleventyConfig) {
  // `eleventy --serve` (local preview) skips slow work that only matters for the
  // deployed site. `eleventy` (production build) is unchanged.
  const isServe = process.env.ELEVENTY_RUN_MODE === "serve";

  // Plugins
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(syntaxHighlight);
  // Serve: use the original images instead of re-encoding them.
  eleventyConfig.addPlugin(
    eleventyImageTransformPlugin,
    isServe ? { formats: ["passthrough"] } : {},
  );

  if (isServe) {
    // Social preview images take ~45s to render (each inlines a full cover
    // image as base64) and aren't visible in a local preview.
    eleventyConfig.addShortcode("ogImage", () => "");
    eleventyConfig.ignores.add("src/og-image.og.njk");
  } else {
    eleventyConfig.addPlugin(EleventyPluginOgImage, {
      satoriOptions: {
        width: 1200,
        height: 630,
        fonts: [
          {
            name: "Lato",
            data: readFileSync("src/fonts/Lato-Black.ttf"),
            weight: 900,
            style: "normal",
          },
        ],
      },
    });
  }

  // Configure markdown-it with HTML enabled
  eleventyConfig.setLibrary(
    "md",
    markdownIt({
      html: true,
    }),
  );

  // Markdown extensions
  eleventyConfig.amendLibrary("md", (mdLib) => mdLib.use(markdownItFootnote));
  eleventyConfig.amendLibrary("md", (mdLib) => mdLib.use(namedCodeBlocks));
  const slugify = (s) =>
    encodeURIComponent(String(s).trim().toLowerCase().replace(/\s+/g, "-"));
  eleventyConfig.amendLibrary("md", (mdLib) =>
    mdLib.use(markdownItAnchor, {
      slugify,
      permalink: markdownItAnchor.permalink.ariaHidden({ placement: "after" }),
    }),
  );
  eleventyConfig.amendLibrary("md", (mdLib) =>
    mdLib.use(markdownItTableOfContents, {
      slugify,
      includeLevel: [2, 3],
      transformContainerOpen: () =>
        '<details class="table-of-contents"><summary>Contents</summary>',
      transformContainerClose: () => "</details>",
    }),
  );

  // Static assets
  eleventyConfig.addPassthroughCopy({
    "src/css/output.css": "css/output.css",
    "src/css/input.css": "css/input.css",
    "src/images": "images",
    "src/videos": "videos",
  });
  eleventyConfig.addPassthroughCopy("src/fonts/**/*");
  eleventyConfig.addPassthroughCopy("src/js");
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  // Filters
  eleventyConfig.addFilter("currentDate", () => new Date());
  eleventyConfig.addFilter("currentYear", () => new Date().getFullYear());

  eleventyConfig.addFilter("age", () => {
    const birthDate = new Date(1998, 2, 3);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (
      today <
      new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate())
    ) {
      age--;
    }
    return age;
  });

  eleventyConfig.addFilter("isOlderThanOneYear", (date) => {
    if (!date) return false;
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    return date < oneYearAgo;
  });

  eleventyConfig.addFilter("getAllTags", (collection) => {
    const tagSet = new Set();
    for (const item of collection) {
      (item.data.tags || []).forEach((tag) => tagSet.add(tag));
    }
    return Array.from(tagSet);
  });

  // Used by og-image.og.njk. Shrinks the cover to the 1200x630 social-preview
  // size first: the og-image plugin parses this string, and inlining the full
  // PNG made each preview take ~2s to render.
  eleventyConfig.addNunjucksAsyncShortcode(
    "inlineImage",
    async function (imagePath) {
      const fullPath = path.join("src", imagePath);
      const image = await sharp(fullPath)
        .resize(1200, 630, { fit: "cover" })
        .jpeg({ quality: 75, mozjpeg: true })
        .toBuffer();
      return `data:image/jpeg;base64,${image.toString("base64")}`;
    },
  );

  eleventyConfig.addTransform("htmlmin", async function (content) {
    if (this.page.outputPath && this.page.outputPath.endsWith(".html")) {
      let minified = await htmlmin.minify(content, {
        // Options: https://github.com/j9t/html-minifier-next?tab=readme-ov-file#options-quick-reference
        collapseBooleanAttributes: true,
        collapseWhitespace: true,
        decodeEntities: true,
        minifyCSS: true,
        minifyJS: true,
        preventAttributesEscaping: true,
        removeComments: true,
        removeOptionalTags: true,
        removeRedundantAttributes: true,
      });
      return minified;
    }
    return content;
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data",
    },
    templateFormats: ["md", "njk", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
