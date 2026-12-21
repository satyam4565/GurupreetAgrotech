import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { ApplicationStatus, ContactStatus, JobStatus } from "@/generated/prisma/enums";
import { ServiceError } from "@/lib/auth/guards";
import { consume, waitMessage } from "@/lib/auth/rate-limit";
import {
  applicationSchema,
  contactSchema,
  jobSchema,
  normalizePhone,
} from "@/lib/validation/schemas";
import { cleanText, slugify } from "@/lib/utils";
import { parseIstDate } from "@/lib/dates";
import { writeAudit } from "@/lib/services/audit";
import { notifyAdmins } from "@/lib/services/notifications";
import { like, paged } from "@/lib/services/query";
import { RESUME_KINDS, deleteStored, storeFile, validateUpload } from "@/lib/storage/files";
import { sendEmails, type OutgoingEmail } from "@/lib/email";

// ───────────────────────── jobs ─────────────────────────

/** Open jobs that have not passed their closing date. */
export async function listOpenJobs() {
  const now = new Date();
  return db.jobPosting.findMany({
    where: { status: "OPEN", OR: [{ closesAt: null }, { closesAt: { gt: now } }] },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOpenJobBySlug(slug: string) {
  const job = await db.jobPosting.findUnique({ where: { slug } });
  if (!job || job.status !== "OPEN") return null;
  if (job.closesAt && job.closesAt <= new Date()) return null;
  return job;
}

export async function listAdminJobs() {
  return db.jobPosting.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { applications: true } } },
  });
}

export async function getAdminJob(id: string) {
  return db.jobPosting.findUnique({ where: { id } });
}

async function uniqueJobSlug(tx: Prisma.TransactionClient, title: string, excludeId?: string) {
  const root = slugify(title) || "job";
  let slug = root;
  for (let i = 2; i < 200; i++) {
    const clash = await tx.jobPosting.findUnique({ where: { slug } });
    if (!clash || clash.id === excludeId) return slug;
    slug = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export async function saveJob(admin: { id: string }, rawInput: unknown, id?: string, ip?: string) {
  const input = jobSchema.parse(rawInput);
  return db.$transaction(async (tx) => {
    const data = {
      title: cleanText(input.title),
      department: cleanText(input.department) || null,
      location: cleanText(input.location),
      employmentType: input.employmentType,
      description: cleanText(input.description, { multiline: true }),
      requirements: cleanText(input.requirements, { multiline: true }) || null,
      closesAt: input.closesAt ? parseIstDate(input.closesAt) : null,
      status: input.status,
    };
    let job;
    if (id) {
      if (!(await tx.jobPosting.findUnique({ where: { id } }))) throw new ServiceError("Job not found.", "NOT_FOUND");
      job = await tx.jobPosting.update({ where: { id }, data });
    } else {
      job = await tx.jobPosting.create({
        data: { ...data, slug: await uniqueJobSlug(tx, data.title), createdById: admin.id },
      });
    }
    await writeAudit(tx, {
      actorId: admin.id,
      action: id ? "job.update" : "job.create",
      entityType: "JobPosting",
      entityId: job.id,
      metadata: { title: job.title, status: job.status },
      ip,
    });
    return job;
  });
}

export async function setJobStatus(admin: { id: string }, id: string, status: JobStatus) {
  const res = await db.jobPosting.updateMany({ where: { id }, data: { status } });
  if (res.count !== 1) throw new ServiceError("Job not found.", "NOT_FOUND");
  await writeAudit(db, { actorId: admin.id, action: "job.set_status", entityType: "JobPosting", entityId: id, metadata: { status } });
}

// ───────────────────────── applications ─────────────────────────

export async function submitApplication(
  rawInput: unknown,
  resume: { name: string; buffer: Buffer } | null,
  ip: string,
) {
  const input = applicationSchema.parse(rawInput);
  const limit = await consume(`apply:ip:${ip}`, 5, 60 * 60);
  if (!limit.allowed) throw new ServiceError(waitMessage(limit), "LIMIT");

  const job = await db.jobPosting.findUnique({ where: { id: input.jobId } });
  if (!job || job.status !== "OPEN" || (job.closesAt && job.closesAt <= new Date())) {
    throw new ServiceError("This position is no longer accepting applications.", "INVALID_STATE");
  }
  if (!resume) throw new ServiceError("Please attach your resume (PDF, DOC or DOCX).");
  const check = validateUpload(resume, RESUME_KINDS);
  if (!check.ok) throw new ServiceError(check.error);

  const key = await storeFile("resumes", check.file);
  try {
    const emails: OutgoingEmail[] = [];
    const app = await db.$transaction(async (tx) => {
      const a = await tx.jobApplication.create({
        data: {
          jobId: job.id,
          applicantName: cleanText(input.applicantName),
          email: input.email,
          phone: normalizePhone(input.phone),
          coverNote: cleanText(input.coverNote, { multiline: true }) || null,
          resumeKey: key,
          resumeName: check.file.originalName,
          resumeMime: check.file.mime,
          resumeSize: check.file.size,
        },
      });
      emails.push(
        ...(await notifyAdmins(tx, {
          type: "GENERAL",
          title: "New job application",
          body: `${a.applicantName} applied for ${job.title}.`,
          href: `/admin/applications`,
        })),
      );
      return a;
    });
    sendEmails(emails);
    return { id: app.id, jobTitle: job.title };
  } catch (err) {
    await deleteStored(key);
    throw err;
  }
}

export async function listApplications(opts: {
  q?: string;
  jobId?: string;
  status?: ApplicationStatus;
  page: number;
  pageSize: number;
}) {
  const where: Prisma.JobApplicationWhereInput = {
    ...(opts.jobId ? { jobId: opts.jobId } : {}),
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.q ? { OR: [{ applicantName: like(opts.q) }, { email: like(opts.q) }] } : {}),
  };
  const [items, total] = await Promise.all([
    db.jobApplication.findMany({
      where,
      include: { job: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
    }),
    db.jobApplication.count({ where }),
  ]);
  return paged(items, total, opts.page, opts.pageSize);
}

export async function updateApplication(
  admin: { id: string },
  id: string,
  data: { status?: ApplicationStatus; adminNotes?: string },
) {
  const res = await db.jobApplication.updateMany({
    where: { id },
    data: {
      ...(data.status ? { status: data.status } : {}),
      ...(data.adminNotes !== undefined ? { adminNotes: cleanText(data.adminNotes, { multiline: true }).slice(0, 2000) || null } : {}),
    },
  });
  if (res.count !== 1) throw new ServiceError("Application not found.", "NOT_FOUND");
  await writeAudit(db, { actorId: admin.id, action: "application.update", entityType: "JobApplication", entityId: id, metadata: { status: data.status } });
}

export async function getApplicationResume(id: string) {
  return db.jobApplication.findUnique({
    where: { id },
    select: { resumeKey: true, resumeName: true, resumeMime: true },
  });
}

// ───────────────────────── contact ─────────────────────────

export async function submitContact(rawInput: unknown, ip: string) {
  const input = contactSchema.parse(rawInput);
  const limit = await consume(`contact:ip:${ip}`, 5, 60 * 60);
  if (!limit.allowed) throw new ServiceError(waitMessage(limit), "LIMIT");
  const emails: OutgoingEmail[] = [];
  await db.$transaction(async (tx) => {
    const m = await tx.contactMessage.create({
      data: {
        name: cleanText(input.name),
        email: input.email,
        phone: input.phone ? normalizePhone(input.phone) : null,
        subject: cleanText(input.subject),
        message: cleanText(input.message, { multiline: true }),
      },
    });
    emails.push(
      ...(await notifyAdmins(tx, {
        type: "GENERAL",
        title: "New contact message",
        body: `${m.name}: ${m.subject}`,
        href: `/admin/messages`,
      })),
    );
  });
  sendEmails(emails);
}

export async function listContactMessages(opts: { q?: string; status?: ContactStatus; page: number; pageSize: number }) {
  const where: Prisma.ContactMessageWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.q ? { OR: [{ name: like(opts.q) }, { email: like(opts.q) }, { subject: like(opts.q) }] } : {}),
  };
  const [items, total] = await Promise.all([
    db.contactMessage.findMany({ where, orderBy: { createdAt: "desc" }, skip: (opts.page - 1) * opts.pageSize, take: opts.pageSize }),
    db.contactMessage.count({ where }),
  ]);
  return paged(items, total, opts.page, opts.pageSize);
}

export async function setContactStatus(admin: { id: string }, id: string, status: ContactStatus) {
  const res = await db.contactMessage.updateMany({ where: { id }, data: { status, handledById: admin.id } });
  if (res.count !== 1) throw new ServiceError("Message not found.", "NOT_FOUND");
}
