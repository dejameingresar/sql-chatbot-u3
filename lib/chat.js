const { getDb, resetDb } = require("./db");
const { parse, norm } = require("./parser");

const COLUMNS = ["id", "nombre", "categoria", "precio", "stock"];

function money(value) {
  return "$ " + Number(value || 0).toFixed(2);
}

function findProducts(db, nombre) {
  const target = norm(nombre);
  if (!target) return [];
  const all = db.exec("SELECT * FROM productos");
  const exact = all.filter((p) => norm(p.nombre) === target);
  if (exact.length) return exact;
  return all.filter((p) => norm(p.nombre).includes(target) || target.includes(norm(p.nombre)));
}

function handle({ message, reset } = {}) {
  const db = getDb();

  if (reset) {
    resetDb();
    return {
      answer: "Base reiniciada con los 14 productos de ejemplo.",
      sql: null,
      params: [],
      columns: COLUMNS,
      rows: [],
      intent: "reset"
    };
  }

  const cmd = parse(message);

  if (cmd.intent === "help") {
    return {
      answer:
        "Puedo consultar y modificar la base en lenguaje natural. Ejemplos: " +
        "\"muéstrame los laptops\", \"productos con stock menor a 10\", " +
        "\"cuántos productos hay\", \"stock total\", \"agrega producto Teclado HyperX categoria perifericos precio 79 stock 15\", " +
        "\"actualiza el stock de ThinkPad E14 a 20\", \"elimina el producto JBL Charge 5\".",
      sql: null,
      params: [],
      columns: COLUMNS,
      rows: [],
      intent: "help"
    };
  }

  if (cmd.intent === "insert") {
    if (!cmd.nombre) throw new Error("Falta el nombre del producto.");
    db.exec(
      "INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)",
      [cmd.nombre, cmd.categoria, cmd.precio, cmd.stock]
    );
    const rows = db.exec("SELECT * FROM productos ORDER BY id DESC LIMIT 1");
    return {
      answer:
        "Producto agregado: " + rows[0].nombre + " (" + rows[0].categoria + "), " +
        money(rows[0].precio) + ", stock " + rows[0].stock + ".",
      sql: "INSERT INTO productos (nombre, categoria, precio, stock) VALUES (?, ?, ?, ?)",
      params: [cmd.nombre, cmd.categoria, cmd.precio, cmd.stock],
      columns: COLUMNS,
      rows,
      intent: "insert"
    };
  }

  if (cmd.intent === "update") {
    const matches = findProducts(db, cmd.nombre);
    if (!matches.length) {
      return {
        answer: "No encontré un producto que coincida con \"" + cmd.nombre + "\".",
        sql: null,
        params: [],
        columns: COLUMNS,
        rows: [],
        intent: "update"
      };
    }
    const target = matches[0];
    db.exec("UPDATE productos SET " + cmd.field + " = ? WHERE id = ?", [cmd.value, target.id]);
    const rows = db.exec("SELECT * FROM productos WHERE id = ?", [target.id]);
    return {
      answer:
        "Actualicé el " + cmd.field + " de " + target.nombre + " a " +
        (cmd.field === "precio" ? money(cmd.value) : cmd.value) + ".",
      sql: "UPDATE productos SET " + cmd.field + " = ? WHERE id = ?",
      params: [cmd.value, target.id],
      columns: COLUMNS,
      rows,
      intent: "update"
    };
  }

  if (cmd.intent === "delete") {
    const matches = findProducts(db, cmd.nombre);
    if (!matches.length) {
      return {
        answer: "No encontré un producto que coincida con \"" + cmd.nombre + "\".",
        sql: null,
        params: [],
        columns: COLUMNS,
        rows: [],
        intent: "delete"
      };
    }
    const target = matches[0];
    db.exec("DELETE FROM productos WHERE id = ?", [target.id]);
    return {
      answer: "Producto eliminado: " + target.nombre + ".",
      sql: "DELETE FROM productos WHERE id = ?",
      params: [target.id],
      columns: COLUMNS,
      rows: [],
      intent: "delete"
    };
  }

  if (cmd.intent === "count") {
    const params = [];
    let sql = "SELECT COUNT(*) AS n FROM productos";
    if (cmd.categoria) {
      sql += " WHERE categoria = ?";
      params.push(cmd.categoria);
    }
    const rows = db.exec(sql, params);
    return {
      answer: "Hay " + rows[0].n + " productos" + (cmd.categoria ? " en " + cmd.categoria : "") + ".",
      sql,
      params,
      columns: ["total"],
      rows,
      intent: "count"
    };
  }

  if (cmd.intent === "agg") {
    let sql;
    if (cmd.kind === "stock_total") sql = "SELECT SUM(stock) AS suma FROM productos";
    if (cmd.kind === "precio_promedio") sql = "SELECT AVG(precio) AS prom FROM productos";
    if (cmd.kind === "mas_caro") sql = "SELECT * FROM productos ORDER BY precio DESC LIMIT 1";
    if (cmd.kind === "mas_barato") sql = "SELECT * FROM productos ORDER BY precio ASC LIMIT 1";
    const rows = db.exec(sql);
    let answer;
    if (cmd.kind === "stock_total") answer = "Stock total: " + rows[0].suma + " unidades.";
    else if (cmd.kind === "precio_promedio") answer = "Precio promedio: " + money(rows[0].prom) + ".";
    else answer = (cmd.kind === "mas_caro" ? "Más caro: " : "Más barato: ") + rows[0].nombre + " (" + money(rows[0].precio) + ").";
    return {
      answer,
      sql,
      params: [],
      columns: cmd.kind.startsWith("mas_") ? COLUMNS : ["total"],
      rows,
      intent: "agg"
    };
  }

  // SELECT
  const f = cmd.filters || {};
  const where = [];
  const params = [];
  let sql = "SELECT id, nombre, categoria, precio, stock FROM productos";

  if (f.categoria) {
    where.push("categoria = ?");
    params.push(f.categoria);
  }
  if (f.stockOp) {
    where.push("stock " + f.stockOp + " ?");
    params.push(f.stockVal);
  }
  if (f.precioOp) {
    where.push("precio " + f.precioOp + " ?");
    params.push(f.precioVal);
  }
  if (f.nombre) {
    where.push("LOWER(nombre) LIKE ?");
    params.push("%" + norm(f.nombre) + "%");
  }
  if (where.length) sql += " WHERE " + where.join(" AND ");
  if (f.order) sql += " ORDER BY precio " + f.order;
  if (f.top) sql += " LIMIT " + parseInt(f.top, 10);

  const rows = db.exec(sql, params);
  let answer;
  if (!rows.length) {
    answer = "No encontré productos con ese criterio.";
  } else if (rows.length === 1) {
    answer = "Encontré 1 producto: " + rows[0].nombre + " (" + money(rows[0].precio) + ", stock " + rows[0].stock + ").";
  } else {
    answer = "Encontré " + rows.length + " productos.";
  }

  return { answer, sql, params, columns: COLUMNS, rows, intent: "select" };
}

module.exports = { handle };
