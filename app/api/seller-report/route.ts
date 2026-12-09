import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { OrderStatus } from "@prisma/client";

export async function POST(request: NextRequest) {
  const user = await requireUser("SELLER");
  const shop = await db.shop.findFirst({
    where: { ownerId: user.id, status: "APPROVED" },
  });
  if (!shop) return NextResponse.json({ error: "Approved shop required." }, { status: 403 });
  const body = await request.json();
  const start = typeof body.startDate === "string" && body.startDate ? new Date(body.startDate + "T00:00:00Z") : null;
  const end = typeof body.endDate === "string" && body.endDate ? new Date(body.endDate + "T23:59:59.999Z") : null;
  if (start && end && start > end) return NextResponse.json({ error: "Start date cannot be after end date." }, { status: 400 });
  const status = typeof body.status === "string" && body.status ? body.status as OrderStatus : undefined;
  const product = typeof body.product === "string" ? body.product : "";
  const orders = await db.order.findMany({
    where: {
      shopId: shop.id,
      ...(start || end ? { createdAt: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } } : {}),
      ...(status ? { status } : {}),
      ...(product ? { items: { some: { productId: product } } } : {}),
    },
    include: {
      user: { select: { name: true, email: true } },
      items: { select: { name: true, quantity: true, price: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const format = body.format === "xlsx" ? "xlsx" : body.format === "pdf" ? "pdf" : "json";
  if (format === "json") {
    return NextResponse.json({
      shop: { name: shop.name, region: shop.region, contact: shop.contact },
      generatedAt: new Date().toISOString(),
      orders: orders.map((order) => ({
        id: order.id,
        status: order.status,
        date: order.createdAt.toISOString(),
        customer: order.recipient || order.user.name,
        email: order.user.email,
        total: Number(order.total),
        items: order.items.map((item) => ({ name: item.name, quantity: item.quantity, unitPrice: Number(item.price), total: item.quantity * Number(item.price) })),
      })),
    });
  }
  if (format === "xlsx") {
    const { default: ExcelJS } = await import("exceljs");
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Sales Report");
    sheet.addRow(["HeriTrip Sales Report", shop.name]);
    sheet.addRow(["Generated", new Date().toISOString()]);
    sheet.addRow(["Order ID","Customer","Order Date","Product","Quantity","Unit Price","Total Amount","Status"]);
    for (const order of orders) {
      for (const item of order.items) {
        sheet.addRow([order.id, order.recipient || order.user.name, order.createdAt.toISOString().slice(0, 10), item.name, item.quantity, Number(item.price), item.quantity * Number(item.price), order.status]);
      }
    }
    sheet.columns.forEach((column) => { column.width = 18; });
    const buffer = await workbook.xlsx.writeBuffer();
    return new NextResponse(buffer as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="haritrip-sales-report.xlsx"',
      },
    });
  }
  const { default: PDFDocument } = await import("pdfkit");
  const chunks: Buffer[] = [];
  const doc = new PDFDocument({ margin: 40 });
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const pdfReady = new Promise<Buffer>((resolve) => doc.on("end", () => resolve(Buffer.concat(chunks))));
  doc.fontSize(18).text("HeriTrip Sales Report", { align: "left" });
  doc.moveDown(0.3).fontSize(10).text(`Store: ${shop.name}`);
  doc.text(`Generated: ${new Date().toLocaleString("en-MM")}`);
  doc.moveDown();
  if (!orders.length) doc.text("No orders match the selected filters.");
  for (const order of orders) {
    doc.fontSize(11).text(`Order ${order.id.slice(-8).toUpperCase()} · ${order.status} · ${Number(order.total).toLocaleString("en-MM")} MMK`);
    doc.fontSize(9).text(`Customer: ${order.recipient || order.user.name} · ${order.createdAt.toISOString().slice(0, 10)}`);
    for (const item of order.items) doc.text(`${item.name} · ${item.quantity} x ${(Number(item.price)).toLocaleString("en-MM")} MMK = ${(item.quantity * Number(item.price)).toLocaleString("en-MM")} MMK`);
    doc.moveDown(0.5);
  }
  doc.end();
  const buffer = await pdfReady;
  return new NextResponse(buffer as BodyInit, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="haritrip-sales-report.pdf"' },
  });
}
