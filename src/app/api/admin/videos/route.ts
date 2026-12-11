import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { logSecurityEvent } from "@/lib/security";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const videos = await db.video.findMany({
      orderBy: [{ orderIndex: "asc" }, { createdAt: "asc" }],
      select: {
        id: true,
        title: true,
        description: true,
        videoUrl: true,
        thumbnailUrl: true,
        duration: true,
        completionThreshold: true,
        orderIndex: true,
        status: true,
        createdAt: true,
        _count: {
          select: { videoProgress: true },
        },
      },
    });

    return NextResponse.json({ videos });
  } catch (error) {
    console.error("Admin videos GET error:", error);
    return NextResponse.json({ error: "Failed to fetch training videos" }, { status: 500 });
  }
}

async function getDefaultModuleId(adminId: string): Promise<string> {
  const existingModule = await db.module.findFirst({
    orderBy: { orderIndex: "asc" },
    select: { id: true },
  });

  if (existingModule) return existingModule.id;

  let course = await db.course.findFirst({
    where: { status: "PUBLISHED" },
    select: { id: true },
  });

  if (!course) {
    course = await db.course.create({
      data: {
        title: "Strongmate Chemicals & Qlumate Complete Tutorial Program",
        description: "Official 10-Lesson Training Program",
        category: "Training",
        difficulty: "All Levels",
        estimatedDuration: "3.5 Hours",
        trainerId: adminId,
        status: "PUBLISHED",
      },
      select: { id: true },
    });
  }

  const defaultModule = await db.module.create({
    data: {
      courseId: course.id,
      title: "Training Videos",
      description: "Main Training Video Series",
      orderIndex: 1,
    },
    select: { id: true },
  });

  return defaultModule.id;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const {
      title,
      description,
      videoUrl,
      thumbnailUrl,
      duration,
      completionThreshold,
      orderIndex,
    } = await req.json();

    if (!title || !videoUrl) {
      return NextResponse.json({ error: "Video Title and Video URL are required" }, { status: 400 });
    }

    const targetModuleId = await getDefaultModuleId(admin.id);
    const currentCount = await db.video.count();

    const newVideo = await db.video.create({
      data: {
        moduleId: targetModuleId,
        title: title.trim(),
        description: description ? description.trim() : "Training Video Lesson",
        videoUrl: videoUrl.trim(),
        thumbnailUrl: thumbnailUrl ? thumbnailUrl.trim() : null,
        duration: Number(duration) || 300,
        completionThreshold: Number(completionThreshold) || 90,
        orderIndex: orderIndex ? Number(orderIndex) : currentCount + 1,
        status: "ACTIVE",
        isEncrypted: true,
      },
    });

    await logSecurityEvent({
      userId: admin.id,
      empId: admin.empId,
      action: "VIDEO_UPLOADED_BY_ADMIN",
      details: `Admin added training video "${newVideo.title}" (${newVideo.id})`,
      ipAddress: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "Browser Client",
    });

    return NextResponse.json({ success: true, video: newVideo });
  } catch (error) {
    console.error("Video upload error:", error);
    return NextResponse.json({ error: "Failed to add training video" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const {
      id,
      title,
      description,
      videoUrl,
      thumbnailUrl,
      duration,
      completionThreshold,
      orderIndex,
      status,
    } = await req.json();

    if (!id) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 });
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description.trim();
    if (videoUrl !== undefined) updateData.videoUrl = videoUrl.trim();
    if (thumbnailUrl !== undefined) updateData.thumbnailUrl = thumbnailUrl ? thumbnailUrl.trim() : null;
    if (duration !== undefined) updateData.duration = Number(duration) || 300;
    if (completionThreshold !== undefined) updateData.completionThreshold = Number(completionThreshold) || 90;
    if (orderIndex !== undefined) updateData.orderIndex = Number(orderIndex) || 1;
    if (status !== undefined) updateData.status = status;

    const updated = await db.video.update({
      where: { id },
      data: updateData,
    });

    await logSecurityEvent({
      userId: admin.id,
      empId: admin.empId,
      action: "VIDEO_UPDATED_BY_ADMIN",
      details: `Admin updated video "${updated.title}" (${updated.id})`,
      ipAddress: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "Browser Client",
    });

    return NextResponse.json({ success: true, video: updated });
  } catch (error) {
    console.error("Video update error:", error);
    return NextResponse.json({ error: "Failed to update training video" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await getCurrentUser();
    if (!admin || admin.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 403 });
    }

    const urlId = req.nextUrl.searchParams.get("id");
    let videoId = urlId;

    if (!videoId) {
      try {
        const body = await req.json();
        videoId = body?.id;
      } catch {
        // no body
      }
    }

    if (!videoId) {
      return NextResponse.json({ error: "Video ID is required" }, { status: 400 });
    }

    const deleted = await db.video.delete({
      where: { id: videoId },
    });

    await logSecurityEvent({
      userId: admin.id,
      empId: admin.empId,
      action: "VIDEO_DELETED_BY_ADMIN",
      details: `Admin deleted video "${deleted.title}" (${deleted.id})`,
      ipAddress: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "Browser Client",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Video delete error:", error);
    return NextResponse.json({ error: "Failed to delete training video" }, { status: 500 });
  }
}
