"use strict";
// Copia as bibliotecas instaladas pelo npm para vendor/ (o site funciona sem internet e sem build)
const fs = require("node:fs");
const path = require("node:path");

const RAIZ = path.join(__dirname, "..");
const copiar = (origem, destino) => {
  const de = path.join(RAIZ, "node_modules", origem);
  const para = path.join(RAIZ, "vendor", destino);
  fs.mkdirSync(path.dirname(para), { recursive: true });
  fs.cpSync(de, para, { recursive: true });
  console.log(`${origem} -> vendor/${destino}`);
};

copiar("bootstrap/dist/css/bootstrap.min.css", "bootstrap/bootstrap.min.css");
copiar("bootstrap/dist/js/bootstrap.bundle.min.js", "bootstrap/bootstrap.bundle.min.js");
copiar("bootstrap/LICENSE", "bootstrap/LICENSE");
copiar("bootstrap-icons/font/bootstrap-icons.min.css", "bootstrap-icons/bootstrap-icons.min.css");
copiar("bootstrap-icons/font/fonts", "bootstrap-icons/fonts");
copiar("bootstrap-icons/LICENSE", "bootstrap-icons/LICENSE");
copiar("@supabase/supabase-js/dist/umd", "supabase");
copiar("@supabase/supabase-js/LICENSE", "supabase/LICENSE");
