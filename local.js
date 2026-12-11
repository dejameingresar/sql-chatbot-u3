const express = require("express");
const path = require("path");
const api = require("./api/chat");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.all("/api/chat", (req, res) => api(req, res));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log("SQL Chatbot en http://localhost:" + port));
