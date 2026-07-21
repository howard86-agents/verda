import { prisma } from "@verda/database";
import { NextResponse } from "next/server";
import { guardRole } from "../../_lib/guard-role";
import { deleteStoredObject } from "./storage";

export async function GET() {
  const assets = await prisma.mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(
    assets.map((asset) => ({
      alt: asset.alt,
      createdAt: asset.createdAt.toISOString(),
      filename: asset.filename,
      id: asset.id,
      mimeType: asset.mimeType,
      url: asset.url,
    }))
  );
}

export async function POST(request: Request) {
  const denied = await guardRole(request, "upload_media");
  if (denied) {
    return denied;
  }

  const body = (await request.json()) as Partial<{
    alt: string;
    filename: string;
    id: string;
    mimeType: string;
    path: string;
    provider: string;
    url: string;
  }>;
  if (!(body.filename && body.mimeType && body.path && body.url)) {
    return NextResponse.json(
      { error: "filename, mimeType, path and url are required" },
      { status: 400 }
    );
  }

  const asset = await prisma.mediaAsset.create({
    data: {
      alt: body.alt || "",
      filename: body.filename,
      id: body.id,
      mimeType: body.mimeType,
      path: body.path,
      provider: body.provider || "local",
      url: body.url,
    },
  });

  return NextResponse.json(
    {
      alt: asset.alt,
      createdAt: asset.createdAt.toISOString(),
      filename: asset.filename,
      id: asset.id,
      mimeType: asset.mimeType,
      url: asset.url,
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const denied = await guardRole(request, "upload_media");
  if (denied) {
    return denied;
  }

  const id = new URL(request.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }

  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await deleteStoredObject(existing.provider, existing.path);
  await prisma.mediaAsset.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
