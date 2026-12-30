function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value) {
  const safe = typeof value === "string" && /^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" + value : value;
  return `"${String(safe ?? "").replaceAll('"', '""')}"`;
}

async function logoData() {
  try {
    const logo = new Image();
    logo.src = "/skillongo.svg";
    await logo.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 72;
    canvas.getContext("2d").drawImage(logo, 0, 0, 72, 72);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function exportAdminReport({ format, title, period, columns, rows }) {
  const fileName = "skillongo-" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
  const headers = columns.map(([label]) => label);
  const records = rows.map((row) => columns.map(([, key]) => row[key] ?? ""));
  const range = `${period.from || "Beginning"} to ${period.to || "Present"} (UTC)`;
  if (format === "csv") {
    const csv = [headers, ...records].map((row) => row.map(csvCell).join(",")).join("\r\n");
    download(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), fileName + ".csv");
    return;
  }
  if (format === "xlsx") {
    const { utils, write } = await import("@e965/xlsx");
    const book = utils.book_new();
    const sheet = utils.aoa_to_sheet([[title], ["Reporting period", range], ["Generated", new Date().toISOString()],
      ["Matching records", rows.length], [], headers, ...records]);
    sheet["!cols"] = headers.map((label) => ({ wch: Math.max(16, label.length + 4) }));
    utils.book_append_sheet(book, sheet, "Report");
    download(new Blob([write(book, { type: "array", bookType: "xlsx" })],
      { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), fileName + ".xlsx");
    return;
  }
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), logoData()]);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const width = 273 / headers.length;
  const drawHeader = () => {
    if (logo) doc.addImage(logo, "PNG", 12, 11, 9, 9);
    doc.setTextColor(101, 69, 221).setFontSize(19).text("SkillOnGo | " + title, logo ? 25 : 12, 18);
    doc.setTextColor(55, 60, 79).setFontSize(10)
      .text(`Period: ${range}   |   Generated: ${new Date().toISOString().slice(0, 10)}   |   ${rows.length} records`, 12, 27);
    doc.setFillColor(101, 69, 221).rect(12, 32, 273, 9, "F");
    doc.setTextColor(255).setFontSize(9);
    headers.forEach((label, i) => doc.text(label, 14 + width * i, 38, { maxWidth: width - 4 }));
    doc.setTextColor(25, 23, 41);
    return 41;
  };
  let cursor = drawHeader();
  records.forEach((record, rowIndex) => {
    const cells = record.map((value) => doc.splitTextToSize(String(value), width - 4));
    const lines = Math.max(...cells.map((cell) => cell.length));
    for (let offset = 0; offset < lines; offset += 30) {
      const height = Math.min(lines - offset, 30) * 4 + 4;
      if (cursor + height > 194) { doc.addPage(); cursor = drawHeader(); }
      if (rowIndex % 2 === 0) doc.setFillColor(246, 244, 255).rect(12, cursor, 273, height, "F");
      cells.forEach((cell, index) => doc.text(cell.slice(offset, offset + 30), 14 + width * index, cursor + 4, { lineHeightFactor: 1.25 }));
      cursor += height;
    }
  });
  for (let page = 1; page <= doc.getNumberOfPages(); page++) {
    doc.setPage(page).setFontSize(9).setTextColor(100).text(`${page} / ${doc.getNumberOfPages()}`, 285, 202, { align: "right" });
  }
  doc.save(fileName + ".pdf");
}
