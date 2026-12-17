const prisma = require("../src/db");
const bcrypt = require("bcryptjs");

async function main() {
  const passwordHash = await bcrypt.hash("DemoPass123!", 12);

  const facilityNames = [
    "Kakuma Health Centre",
    "Lopur Health Facility",
    "Nakalale Health Facility"
  ];

  const facilities = [];

  for (const name of facilityNames) {
    const facility = await prisma.facility.upsert({
      where: { id: name.toLowerCase().replaceAll(" ", "-") },
      update: {},
      create: {
        id: name.toLowerCase().replaceAll(" ", "-"),
        name,
        facilityType: "Health Facility",
        location: "Kakuma, Turkana County, Kenya"
      }
    });

    facilities.push(facility);
  }

  const demoUsers = [
    { fullName: "CHPulse Administrator", email: "admin@chpulse.demo", role: "SUPER_ADMIN" },
    { fullName: "CHPulse HR Officer", email: "hr@chpulse.demo", role: "HR_OFFICER" },
    { fullName: "CHPulse Supervisor", email: "supervisor@chpulse.demo", role: "SUPERVISOR" },
    { fullName: "Demo Community Health Promoter", email: "chp@chpulse.demo", role: "CHP" },
    { fullName: "CHPulse Programme Manager", email: "manager@chpulse.demo", role: "PROGRAMME_MANAGER" }
  ];

  const users = {};

  for (const userData of demoUsers) {
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        fullName: userData.fullName,
        role: userData.role,
        passwordHash,
        isActive: true
      },
      create: {
        ...userData,
        passwordHash
      }
    });

    users[userData.role] = user;
  }

  const team = await prisma.team.upsert({
    where: { id: "kakuma-team-001" },
    update: { supervisorId: users.SUPERVISOR.id },
    create: {
      id: "kakuma-team-001",
      name: "Kakuma Community Health Team",
      description: "Demonstration CHP team",
      supervisorId: users.SUPERVISOR.id
    }
  });

  await prisma.cHPProfile.upsert({
    where: { userId: users.CHP.id },
    update: {
      teamId: team.id,
      facilityId: facilities[0].id
    },
    create: {
      userId: users.CHP.id,
      staffNumber: "CHP-0001",
      village: "Kakuma",
      communityUnit: "Kakuma Community Unit",
      employmentStatus: "ACTIVE",
      teamId: team.id,
      facilityId: facilities[0].id
    }
  });

  console.log("CHPulse demo data created successfully.");
  console.log("Demo password for all accounts: DemoPass123!");
}

main()
  .catch((error) => {
    console.error("Seed error:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
