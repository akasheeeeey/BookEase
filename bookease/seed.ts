/**
 * Deterministic development seed.
 *
 * Run with: npm run db:seed
 * Safe to re-run: demo records use stable ids/natural keys, and demo
 * appointments for the Lumen Studio business are rebuilt each time.
 *
 * This script needs a live MySQL database and a real DATABASE_URL in .env.
 */

import "dotenv/config";

import { addDays, addMinutes, format } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../src/generated/prisma/client";
import type { AppointmentStatus } from "../src/generated/prisma/enums";
import { hashPassword } from "../src/lib/password";
import { logger } from "../src/lib/utils/logger";

const TZ = "Asia/Kolkata";
const CURRENCY = "INR";
const DEMO_PASSWORD = "Demo1234!";

const url = process.env.DATABASE_URL;
if (!url || url.includes("CHANGE_ME")) {
  throw new Error(
    "DATABASE_URL is not configured. Create .env with real MySQL credentials before seeding.",
  );
}

const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });

const BUSINESS_ID = "seed_biz_lumen_studio";
const OWNER_ID = "seed_user_owner";
const MANAGER_ID = "seed_user_manager";
const STYLIST_USER_ID = "seed_user_stylist";

const STAFF = [
  {
    id: "seed_staff_aarav",
    userId: STYLIST_USER_ID,
    displayName: "Aarav Mehta",
    title: "Senior Stylist",
    email: "aarav@lumen-studio.dev",
    phone: "+919810000101",
    color: "#2563EB",
    sortOrder: 0,
  },
  {
    id: "seed_staff_priya",
    userId: null,
    displayName: "Priya Nair",
    title: "Colour Specialist",
    email: "priya@lumen-studio.dev",
    phone: "+919810000102",
    color: "#0EA5E9",
    sortOrder: 1,
  },
  {
    id: "seed_staff_rohan",
    userId: null,
    displayName: "Rohan Das",
    title: "Skin & Grooming Consultant",
    email: "rohan@lumen-studio.dev",
    phone: "+919810000103",
    color: "#10B981",
    sortOrder: 2,
  },
] as const;

const SERVICES = [
  {
    id: "seed_svc_haircut",
    categoryId: "seed_cat_hair",
    name: "Signature Haircut",
    description: "Consultation, precision cut and finish.",
    durationMinutes: 45,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 10,
    priceCents: 120000,
    color: "#2563EB",
  },
  {
    id: "seed_svc_colour",
    categoryId: "seed_cat_hair",
    name: "Hair Colour",
    description: "Full-head colour with toner and blow-dry.",
    durationMinutes: 120,
    bufferBeforeMinutes: 5,
    bufferAfterMinutes: 15,
    priceCents: 450000,
    color: "#7C3AED",
  },
  {
    id: "seed_svc_beard",
    categoryId: "seed_cat_hair",
    name: "Beard Sculpt",
    description: "Shape, trim and hot-towel finish.",
    durationMinutes: 30,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 5,
    priceCents: 60000,
    color: "#0B1F3A",
  },
  {
    id: "seed_svc_facial",
    categoryId: "seed_cat_skin",
    name: "Express Facial",
    description: "Cleanse, exfoliate and hydrate.",
    durationMinutes: 60,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 10,
    priceCents: 200000,
    color: "#0EA5E9",
  },
  {
    id: "seed_svc_consult",
    categoryId: "seed_cat_skin",
    name: "Skin Consultation",
    description: "Assessment with a take-home routine.",
    durationMinutes: 30,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 0,
    priceCents: 80000,
    color: "#10B981",
  },
  {
    id: "seed_svc_massage",
    categoryId: "seed_cat_skin",
    name: "Head Massage",
    description: "Relaxing scalp and shoulder massage.",
    durationMinutes: 30,
    bufferBeforeMinutes: 0,
    bufferAfterMinutes: 5,
    priceCents: 70000,
    color: "#F59E0B",
  },
] as const;

const CUSTOMERS = [
  { firstName: "Ananya", lastName: "Iyer", email: "ananya.iyer@example.com", phone: "+919820000201" },
  { firstName: "Kabir", lastName: "Shah", email: "kabir.shah@example.com", phone: "+919820000202" },
  { firstName: "Meera", lastName: "Krishnan", email: "meera.krishnan@example.com", phone: "+919820000203" },
  { firstName: "Arjun", lastName: "Patel", email: "arjun.patel@example.com", phone: "+919820000204" },
  { firstName: "Ishita", lastName: "Rao", email: "ishita.rao@example.com", phone: "+919820000205" },
  { firstName: "Vikram", lastName: "Singh", email: "vikram.singh@example.com", phone: "+919820000206" },
  { firstName: "Sneha", lastName: "Menon", email: "sneha.menon@example.com", phone: "+919820000207" },
  { firstName: "Rohit", lastName: "Verma", email: "rohit.verma@example.com", phone: "+919820000208" },
  { firstName: "Nisha", lastName: "Gupta", email: "nisha.gupta@example.com", phone: "+919820000209" },
  { firstName: "Aditya", lastName: "Kulkarni", email: null, phone: "+919820000210" },
  { firstName: "Tanvi", lastName: "Desai", email: null, phone: "+919820000211" },
  { firstName: "Farhan", lastName: "Qureshi", email: "farhan.qureshi@example.com", phone: "+919820000212" },
] as const;

function customerId(index: number) {
  return `seed_cust_${String(index + 1).padStart(2, "0")}`;
}

function atLocal(localDate: string, time: string) {
  return fromZonedTime(`${localDate} ${time}:00`, TZ);
}

async function main() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  // --- Business ---------------------------------------------------------
  const businessData = {
    name: "Lumen Studio",
    slug: "lumen-studio",
    description:
      "A modern hair and skin studio in Indiranagar, Bengaluru. Appointment-only, six days a week.",
    email: "hello@lumen-studio.dev",
    phone: "+918041000300",
    website: "https://lumen-studio.dev",
    addressLine1: "12, 100 Feet Road",
    addressLine2: "Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    postalCode: "560038",
    country: "India",
    timezone: TZ,
    currency: CURRENCY,
    isPublished: true,
    slotIntervalMinutes: 15,
    minLeadTimeMinutes: 60,
    maxAdvanceDays: 60,
    cancelCutoffHours: 12,
  };

  await prisma.business.upsert({
    where: { id: BUSINESS_ID },
    update: businessData,
    create: { id: BUSINESS_ID, ...businessData },
  });

  // --- Users & memberships ---------------------------------------------
  const users = [
    {
      id: OWNER_ID,
      name: "Diya Sharma",
      email: "owner@bookease.dev",
      role: "OWNER" as const,
    },
    {
      id: MANAGER_ID,
      name: "Neha Kapoor",
      email: "manager@bookease.dev",
      role: "ADMIN" as const,
    },
    {
      id: STYLIST_USER_ID,
      name: "Aarav Mehta",
      email: "stylist@bookease.dev",
      role: "STAFF" as const,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { id: user.id },
      update: { name: user.name, email: user.email, passwordHash },
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash,
      },
    });

    await prisma.membership.upsert({
      where: {
        userId_businessId: { userId: user.id, businessId: BUSINESS_ID },
      },
      update: { role: user.role, isActive: true },
      create: {
        userId: user.id,
        businessId: BUSINESS_ID,
        role: user.role,
        isActive: true,
      },
    });
  }

  // --- Catalog ----------------------------------------------------------
  for (const category of [
    { id: "seed_cat_hair", name: "Hair", sortOrder: 0, description: "Cut, colour and grooming." },
    { id: "seed_cat_skin", name: "Skin & Wellness", sortOrder: 1, description: "Facials, consultations and massage." },
  ]) {
    await prisma.serviceCategory.upsert({
      where: { id: category.id },
      update: {
        name: category.name,
        description: category.description,
        sortOrder: category.sortOrder,
      },
      create: { businessId: BUSINESS_ID, ...category },
    });
  }

  for (const service of SERVICES) {
    await prisma.service.upsert({
      where: { id: service.id },
      update: {
        name: service.name,
        description: service.description,
        categoryId: service.categoryId,
        durationMinutes: service.durationMinutes,
        bufferBeforeMinutes: service.bufferBeforeMinutes,
        bufferAfterMinutes: service.bufferAfterMinutes,
        priceCents: service.priceCents,
        color: service.color,
        isActive: true,
        deletedAt: null,
      },
      create: { businessId: BUSINESS_ID, ...service },
    });
  }

  // --- Staff ------------------------------------------------------------
  for (const staff of STAFF) {
    await prisma.staffProfile.upsert({
      where: { id: staff.id },
      update: {
        displayName: staff.displayName,
        title: staff.title,
        email: staff.email,
        phone: staff.phone,
        color: staff.color,
        sortOrder: staff.sortOrder,
        userId: staff.userId,
        isActive: true,
        deletedAt: null,
      },
      create: {
        businessId: BUSINESS_ID,
        ...staff,
        bio: `${staff.displayName} is part of the Lumen Studio team.`,
      },
    });
  }

  await prisma.staffService.deleteMany({ where: { businessId: BUSINESS_ID } });
  await prisma.staffService.createMany({
    data: STAFF.flatMap((staff) =>
      SERVICES.map((service) => ({
        businessId: BUSINESS_ID,
        staffId: staff.id,
        serviceId: service.id,
      })),
    ),
  });

  // --- Weekly hours + time off -----------------------------------------
  await prisma.workingHours.deleteMany({ where: { businessId: BUSINESS_ID } });
  await prisma.workingHours.createMany({
    data: STAFF.flatMap((staff) =>
      [1, 2, 3, 4, 5, 6].flatMap((dayOfWeek) => [
        { businessId: BUSINESS_ID, staffId: staff.id, dayOfWeek, startMinute: 540, endMinute: 780 },
        { businessId: BUSINESS_ID, staffId: staff.id, dayOfWeek, startMinute: 840, endMinute: 1080 },
      ]),
    ),
  });

  const todayLocal = formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
  const baseMidnight = new Date(`${todayLocal}T00:00:00.000Z`);
  const localDateForOffset = (offset: number) =>
    format(addDays(baseMidnight, offset), "yyyy-MM-dd");

  await prisma.timeOff.deleteMany({ where: { businessId: BUSINESS_ID } });
  await prisma.timeOff.createMany({
    data: [
      {
        businessId: BUSINESS_ID,
        staffId: "seed_staff_priya",
        startsAt: atLocal(localDateForOffset(16), "00:00"),
        endsAt: atLocal(localDateForOffset(17), "00:00"),
        type: "VACATION",
        reason: "Annual leave",
      },
      {
        businessId: BUSINESS_ID,
        staffId: "seed_staff_rohan",
        startsAt: atLocal(localDateForOffset(2), "14:00"),
        endsAt: atLocal(localDateForOffset(2), "18:00"),
        type: "PERSONAL",
        reason: "Family commitment",
      },
    ],
  });

  // --- Customers --------------------------------------------------------
  for (const [index, customer] of CUSTOMERS.entries()) {
    const archived = index >= 9;
    await prisma.customer.upsert({
      where: { id: customerId(index) },
      update: {
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        marketingConsent: index % 3 === 0,
        deletedAt: archived ? addDays(new Date(), -30) : null,
        lastVisitAt: archived ? addDays(new Date(), -40) : addDays(new Date(), -(index + 1)),
      },
      create: {
        id: customerId(index),
        businessId: BUSINESS_ID,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
        phone: customer.phone,
        marketingConsent: index % 3 === 0,
        deletedAt: archived ? addDays(new Date(), -30) : null,
        lastVisitAt: archived ? addDays(new Date(), -40) : addDays(new Date(), -(index + 1)),
      },
    });
  }

  // --- Appointments (rebuilt each run) ---------------------------------
  await prisma.appointment.deleteMany({ where: { businessId: BUSINESS_ID } });

  const candidates: { offset: number; staffIndex: number }[] = [];
  for (let offset = -45; offset <= 21; offset += 1) {
    const day = addDays(baseMidnight, offset);
    const dayOfWeek = day.getUTCDay();
    if (dayOfWeek === 0) continue; // closed Sunday
    if (offset < 0 && offset % 2 !== 0) continue;
    if (offset >= 0 && offset % 2 !== 0 && offset % 3 !== 0) continue;

    const staffIndex = (offset + 45) % 3;
    if (offset === 16 && staffIndex === 1) continue; // Priya vacation
    if (offset === 2 && staffIndex === 2) continue; // Rohan partial day off
    candidates.push({ offset, staffIndex });
  }

  const plan = candidates.slice(0, 40);
  const times = ["09:30", "11:00", "14:00"];

  for (const [index, slot] of plan.entries()) {
    const service = SERVICES[(index * 2 + 1) % SERVICES.length];
    const staff = STAFF[slot.staffIndex];
    const customerIndex = (index * 5 + 3) % CUSTOMERS.length;
    const localDate = localDateForOffset(slot.offset);
    const startsAt = atLocal(localDate, times[slot.staffIndex] ?? "10:00");

    let status: AppointmentStatus;
    if (slot.offset < 0) {
      if (index % 11 === 0) status = "CANCELLED";
      else if (index % 17 === 0) status = "NO_SHOW";
      else status = "COMPLETED";
    } else if (slot.offset === 0) {
      status = index % 2 === 0 ? "CONFIRMED" : "PENDING";
    } else {
      status = index % 3 === 0 ? "PENDING" : "CONFIRMED";
    }

    const appointmentId = `seed_appt_${String(index + 1).padStart(3, "0")}`;
    const reference = `BK-SEED${String(index + 1).padStart(2, "0")}`;
    const createdAt = addDays(startsAt, -3);

    await prisma.appointment.create({
      data: {
        id: appointmentId,
        businessId: BUSINESS_ID,
        reference,
        staffId: staff.id,
        customerId: customerId(customerIndex),
        startsAt,
        endsAt: addMinutes(startsAt, service.durationMinutes),
        bufferBeforeMinutes: service.bufferBeforeMinutes,
        bufferAfterMinutes: service.bufferAfterMinutes,
        status,
        source: index % 4 === 0 ? "PUBLIC" : "DASHBOARD",
        priceCents: service.priceCents,
        currency: CURRENCY,
        customerNotes:
          status === "CANCELLED" ? "Customer asked to move the booking." : null,
        internalNotes: index % 7 === 0 ? "Prefers a quiet chair." : null,
        createdById: OWNER_ID,
        cancelledById: status === "CANCELLED" ? OWNER_ID : null,
        cancelledAt:
          status === "CANCELLED" ? addMinutes(startsAt, -60 * 24) : null,
        cancellationReason:
          status === "CANCELLED" ? "Rescheduled by customer" : null,
        createdAt,
        items: {
          create: [
            {
              businessId: BUSINESS_ID,
              serviceId: service.id,
              serviceName: service.name,
              durationMinutes: service.durationMinutes,
              bufferBeforeMinutes: service.bufferBeforeMinutes,
              bufferAfterMinutes: service.bufferAfterMinutes,
              priceCents: service.priceCents,
              sortOrder: 0,
            },
          ],
        },
        statusEvents: {
          create: [
            {
              businessId: BUSINESS_ID,
              fromStatus: null,
              toStatus: status,
              changedById: OWNER_ID,
              reason: status === "CANCELLED" ? "Rescheduled by customer" : null,
              createdAt,
            },
          ],
        },
      },
    });
  }

  const counts = {
    staff: STAFF.length,
    services: SERVICES.length,
    customers: CUSTOMERS.length,
    appointments: plan.length,
  };

  logger.info("Seed complete", { business: businessData.slug, ...counts });
}

main()
  .catch((error) => {
    logger.error("Seed failed", {
      error: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : "Unknown error",
    });
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
