/* site.js — data situs (nama, kontak, skill, tools, bahasa) */
const SITE = {
  name: "Narendra Adinata Anggara",
  monogram: "ANDRA",
  cv: "assets/cv/CV-NamaKamu.pdf",
  email: "rendradinata1606@gmail.com",
  socials: [
    { label: "Instagram", url: "https://www.instagram.com/ndradnata_/" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/rendradinata/" },
    { label: "GitHub", url: "https://github.com/andra16bt" },
  ],
};
const T = "assets/images/tile-logo/";
const SKILLS = [
  { title: "Graphic Design", desc: "Where I started: visuals for a school committee.", chips: ["Social Media Design", "Poster Design", "Typography", "Layout & Composition", "Color Theory"] },
  { title: "Development", desc: "Building websites and small apps from scratch.", chips: ["HTML & CSS", "JavaScript", "Responsive Design", "Basic UI Design", "Basic Database"] },
  { title: "Data Analytics", tag: "Still Learning", desc: "Just getting started, one dataset at a time.", chips: ["Data Cleaning", "Basic SQL", "Data Visualization", "System Analysis"] },
];
const TOOLS = [
  ["Photoshop", "adobe-photoshop-icon.png"], ["Illustrator", "adobe-illustrator-icon.png"], ["Lightroom", "adobe-lightroom-icon.png"],
  ["Premiere Pro", "adobe-premiere-pro-icon.png"], ["Canva", "canva-icon.png"], ["Capcut", "capcut-icon.png"], ["Figma", "figma-icon.png"],
  ["VS Code", "visual-studio-code-icon.png"], ["GitHub", "github.png"], ["Google BigQuery", "google_bigquery_logo_icon_168150.webp"], ["Excel", "excel-icon.png"],
].map(([n, f]) => [n, T + f]);
const LANGS = [
  ["CSS", "css-3.png"], ["HTML", "html-5.png"], ["JavaScript", "js.png"], ["Python", "python-programming-language-icon.png"], ["C#", "c-.png"],
  ["PostgreSQL", "postgresql-icon.png"], ["MySQL", "mysql-icon.png"], ["Java", "java-programming-language-icon.png"], ["PHP", "php-programming-language-icon.png"],
].map(([n, f]) => [n, T + f]);
const STATS = [["3", "Fields"], ["5+", "Projects"], ["7", "Tools"]];
