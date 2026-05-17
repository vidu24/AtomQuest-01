import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  Role,
  UomType,
  type Prisma,
} from "@prisma/client";
import { Pool } from "pg";
import { DEMO_PASSWORD } from "../constants/goals";
import { hashPassword } from "../lib/auth/password";

function resolveDatabaseUrl(): string {
  return (
    process.env.DIRECT_DATABASE_URL ??
    process.env.DATABASE_URL ??
    "postgresql://postgres:postgres@localhost:5432/goal_tracking_portal?schema=public"
  );
}

const pool = new Pool({ connectionString: resolveDatabaseUrl() });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const admin = await prisma.user.upsert({
    where: { email: "admin@atomquest.local" },
    update: { passwordHash, isActive: true },
    create: {
      email: "admin@atomquest.local",
      name: "Avery Admin",
      role: Role.ADMIN,
      department: "People Operations",
      jobTitle: "System Administrator",
      passwordHash,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@atomquest.local" },
    update: { passwordHash, isActive: true },
    create: {
      email: "manager@atomquest.local",
      name: "Morgan Manager",
      role: Role.MANAGER,
      department: "Engineering",
      jobTitle: "Engineering Manager",
      passwordHash,
    },
  });

  const employee = await prisma.user.upsert({
    where: { email: "employee@atomquest.local" },
    update: {
      passwordHash,
      managerId: manager.id,
      isActive: true,
    },
    create: {
      email: "employee@atomquest.local",
      name: "Alex Employee",
      role: Role.EMPLOYEE,
      department: "Engineering",
      jobTitle: "Senior Software Engineer",
      managerId: manager.id,
      passwordHash,
    },
  });

  const year = new Date().getFullYear();
  const cycle = await prisma.goalCycle.upsert({
    where: { year_quarter: { year, quarter: 1 } },
    update: { isActive: true, name: `FY${year} Q1` },
    create: {
      name: `FY${year} Q1`,
      year,
      quarter: 1,
      startDate: new Date(year, 0, 1),
      endDate: new Date(year, 2, 31),
      isActive: true,
    },
  });

  const sharedGoalsData: Prisma.SharedGoalCreateInput[] = [
    {
      title: "Improve platform reliability to 99.9% uptime",
      description: "Reduce incidents and improve observability across core services.",
      thrustArea: "Operational Excellence",
      uomType: UomType.PERCENTAGE,
      target: "99.9%",
      cycle: { connect: { id: cycle.id } },
      createdBy: { connect: { id: admin.id } },
    },
    {
      title: "Increase enterprise NPS by 10 points",
      description: "Deliver customer-centric improvements across onboarding and support.",
      thrustArea: "Customer Experience",
      uomType: UomType.NUMBER,
      target: "+10 NPS",
      cycle: { connect: { id: cycle.id } },
      createdBy: { connect: { id: admin.id } },
    },
  ];

  for (const data of sharedGoalsData) {
    const existing = await prisma.sharedGoal.findFirst({
      where: { title: data.title, cycleId: cycle.id },
    });
    if (!existing) {
      const sg = await prisma.sharedGoal.create({
        data: {
          ...data,
          primaryOwner: { connect: { id: employee.id } },
        },
      });
      await prisma.sharedGoalAssignment.upsert({
        where: {
          sharedGoalId_userId: { sharedGoalId: sg.id, userId: employee.id },
        },
        update: {},
        create: { sharedGoalId: sg.id, userId: employee.id },
      });
    }
  }

  console.log("\n✅ Seed completed\n");
  console.log("Demo users (password for all):", DEMO_PASSWORD);
  console.log("  Admin:    admin@atomquest.local");
  console.log("  Manager:  manager@atomquest.local");
  console.log("  Employee: employee@atomquest.local");
  console.log(`\nActive cycle: ${cycle.name} (${cycle.id})\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
