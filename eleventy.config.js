import markdownIt from "markdown-it";

const md = markdownIt({ html: true, breaks: true, linkify: true });

const ymd = (d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d || ""));

export default function (eleventyConfig) {
  // Static files copied as-is
  eleventyConfig.addPassthroughCopy({ "src/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/fonts": "fonts" });
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.png": "favicon.png" });
  eleventyConfig.addPassthroughCopy({ "src/audio": "audio" });
  eleventyConfig.addPassthroughCopy({ "src/_headers": "_headers" });
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });

  // Collections (content edited in /admin)
  // Datumi so lahko zapisani kot "2026-11-20" (besedilo) ali 2026-11-20 (Date, iz urejevalnika) – poenotimo jih
  const val = (v) => (v instanceof Date ? ymd(v) : v);
  const sortBy = (key, dir = 1) => (a, b) => {
    const x = val(a.data[key]), y = val(b.data[key]);
    return (x > y ? 1 : x < y ? -1 : 0) * dir;
  };

  eleventyConfig.addCollection("dosezki", (api) =>
    api.getFilteredByGlob("src/content/dosezki/*.md").sort(sortBy("razvrscanje", -1))
  );
  eleventyConfig.addCollection("videospoti", (api) =>
    api.getFilteredByGlob("src/content/videospoti/*.md").sort(sortBy("datum", -1))
  );
  eleventyConfig.addCollection("izdelki", (api) =>
    api.getFilteredByGlob("src/content/izdelki/*.md").sort(sortBy("vrstni_red", 1))
  );
  eleventyConfig.addCollection("izvajalci", (api) =>
    api.getFilteredByGlob("src/content/izvajalci/*.md").sort(sortBy("vrstni_red", 1))
  );

  eleventyConfig.addCollection("izidi", (api) =>
    api
      .getFilteredByGlob("src/content/izidi/*.md")
      .filter((p) => p.data.prikazano !== false)
      .sort((a, b) => ymd(b.data.datum).localeCompare(ymd(a.data.datum)))
  );

  eleventyConfig.addCollection("radio", (api) =>
    api
      .getFilteredByGlob("src/content/radio/*.md")
      .filter((p) => p.data.datoteka && p.data.aktivno !== false && p.data.trajanje > 0)
      .sort((a, b) => (a.fileSlug > b.fileSlug ? 1 : -1))
  );

  eleventyConfig.addFilter("ymd", ymd);

  // Slovenska množina: 1 izid, 2 izida, 3–4 izidi, 5+ izidov
  eleventyConfig.addFilter("mnozina", (n, ena, dva, tri, pet) => {
    const m = n % 100;
    return m === 1 ? ena : m === 2 ? dva : m === 3 || m === 4 ? tri : pet;
  });
  // Predlog pred številom: s 13 (trinajstimi), z 18 (osemnajstimi); velja do 199
  eleventyConfig.addFilter("predlog_sz", (n) => {
    if (n >= 100) return "s";
    const prva = n % 10 || Math.floor(n / 10);
    return prva >= 3 && prva <= 7 ? "s" : "z";
  });
  // 040 417 918 → +38640417918
  eleventyConfig.addFilter("tel", (t) => {
    const s = String(t || "").replace(/[^\d+]/g, "");
    return s.startsWith("0") ? "+386" + s.slice(1) : s;
  });

  // Filters
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("head", (arr, n) => (Array.isArray(arr) ? arr.slice(0, n) : arr));
  eleventyConfig.addFilter("ytid", (url) => {
    if (!url) return "";
    const m = String(url).match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
    return m ? m[1] : "";
  });
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v));

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
