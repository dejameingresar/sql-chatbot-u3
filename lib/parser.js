const CATEGORIAS = ["laptops", "monitores", "perifericos", "audio", "almacenamiento"];

function norm(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toNum(value) {
  return Number(String(value).replace(",", "."));
}

function parse(rawInput) {
  const raw = String(rawInput || "").trim();
  const t = norm(raw);

  if (!t) return { intent: "help" };
  if (/\b(ayuda|help|comandos|ejemplos|que puedes|que sabes)\b/.test(t)) return { intent: "help" };
  if (/\b(reset|reinicia|restablece|restablecer|reiniciar)\b/.test(t)) return { intent: "reset" };

  // INSERT
  if (/\b(agrega|anade|crea|inserta|registra)\b/.test(t) && /\bproducto\b/.test(t)) {
    const nameMatch = raw.match(
      /(?:agrega|añade|anade|crea|inserta|registra)\s+(?:un\s+|una\s+)?producto\s+(?:llamado\s+|denominado\s+|de nombre\s+|nombre\s+)?([^,;]+?)(?=\s+(?:de\s+)?categor[ií]a|\s+con\s+precio|\s+precio|\s+stock|,|;|$)/i
    );
    if (nameMatch) {
      const catMatch = raw.match(/(?:categor[ií]a|tipo)\s*(?:de\s*)?["“]?([a-záéíóúñ]+)/i);
      const priceMatch = raw.match(/precio\s*(?:de\s*)?(?:s\/|usd|\$)?\s*(\d+(?:[.,]\d+)?)/i);
      const stockMatch = raw.match(/stock\s*(?:de\s*)?(\d+)/i);
      return {
        intent: "insert",
        nombre: nameMatch[1].trim().replace(/^["“]|["”]$/g, ""),
        categoria: catMatch ? norm(catMatch[1]) : "general",
        precio: priceMatch ? toNum(priceMatch[1]) : 0,
        stock: stockMatch ? parseInt(stockMatch[1], 10) : 0
      };
    }
  }

  // UPDATE
  if (/\b(actualiza|actualizar|cambia|cambiar|modifica|modificar|ajusta|ajustar|pon|poner)\b/.test(t) && /\b(stock|precio)\b/.test(t)) {
    const field = /\bprecio\b/.test(t) ? "precio" : "stock";
    const valueMatch = raw.match(/\b(?:a|en)\s+(?:s\/|\$)?\s*(\d+(?:[.,]\d+)?)/i);
    const nameMatch = raw.match(new RegExp(field + "\\s+(?:de|del)\\s+(.+?)(?=\\s+(?:a|en)\\s+\\d|$)", "i"));
    if (valueMatch && nameMatch) {
      return {
        intent: "update",
        field,
        nombre: nameMatch[1].trim().replace(/^["“]|["”]$/g, ""),
        value: toNum(valueMatch[1])
      };
    }
  }

  // DELETE
  if (/\b(elimina|eliminar|borra|borrar|quita|quitar|remueve|remover)\b/.test(t) && /\bproducto\b/.test(t)) {
    const nameMatch = raw.match(/producto\s+(?:llamado\s+|de nombre\s+)?(.+)/i);
    if (nameMatch) {
      return { intent: "delete", nombre: nameMatch[1].trim().replace(/^["“]|["”]$/g, "") };
    }
  }

  // AGGREGATES
  if (/\b(stock total|total de stock|unidades totales)\b/.test(t)) return { intent: "agg", kind: "stock_total" };
  if (/\b(precio promedio|promedio de precio|precio medio)\b/.test(t)) return { intent: "agg", kind: "precio_promedio" };
  if (/\b(producto mas caro|mas caro|el mas caro)\b/.test(t)) return { intent: "agg", kind: "mas_caro" };
  if (/\b(producto mas barato|mas barato|el mas barato)\b/.test(t)) return { intent: "agg", kind: "mas_barato" };

  // COUNT
  if (/\b(cuantos|cuantas|numero de|total de)\b/.test(t) && /\b(productos|items|registros)\b/.test(t)) {
    return { intent: "count", categoria: CATEGORIAS.find((c) => t.includes(c)) || null };
  }

  // SELECT with filters
  const filters = {};
  const cat = CATEGORIAS.find((c) => t.includes(c));
  if (cat) filters.categoria = cat;

  const stockMatch = t.match(/(?:stock|unidades)\s+(menor|menos|bajo|inferior|mayor|mas|superior)\s*(?:a|de|que)?\s*(\d+)/);
  if (stockMatch) {
    filters.stockOp = /menor|menos|bajo|inferior/.test(stockMatch[1]) ? "<" : ">";
    filters.stockVal = parseInt(stockMatch[2], 10);
  }

  const priceMatch = t.match(/precio\s+(menor|menos|bajo|inferior|mayor|mas|superior)\s*(?:a|de|que)?\s*(\d+(?:[.,]\d+)?)/);
  if (priceMatch) {
    filters.precioOp = /menor|menos|bajo|inferior/.test(priceMatch[1]) ? "<" : ">";
    filters.precioVal = toNum(priceMatch[2]);
  }

  const topMatch = t.match(/(?:top|los|las)\s+(\d+)\s+(?:productos?\s+)?(?:mas\s+caros?|mas\s+baratos?)/);
  if (topMatch) {
    filters.top = parseInt(topMatch[1], 10);
    filters.order = /baratos/.test(topMatch[0]) ? "ASC" : "DESC";
  }

  const nameMatch = raw.match(/productos?\s+(?:llamado\s+|de nombre\s+)?([^,;]+)$/i);
  if (nameMatch && !cat && !stockMatch && !priceMatch && !topMatch) {
    filters.nombre = nameMatch[1].trim().replace(/^["“]|["”]$/g, "");
  }

  if (/\b(lista|listar|muestra|mostrar|ver|dime|cuales|que)\b/.test(t) || cat || stockMatch || priceMatch || topMatch) {
    return { intent: "select", filters };
  }

  // Fallback: treat as a product name search
  return { intent: "select", filters: { nombre: raw } };
}

module.exports = { parse, norm, CATEGORIAS };
