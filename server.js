const express = require("express");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use("/admin", express.static(path.join(__dirname, "admin")));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/status", (_, res) => res.json({
  ok: true,
  message: "Servidor Dermis Studio funcionando. Firebase aún no está conectado."
}));

app.listen(PORT, () => console.log(`Dermis Studio: http://localhost:${PORT}`));
