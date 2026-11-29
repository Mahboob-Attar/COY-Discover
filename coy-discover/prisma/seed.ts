/**
 * Seeds the demo user, 35 profiles, and the "already liked you" relationships.
 * Safe to run repeatedly. Pass --reset to also clear the demo user's swipes and matches,
 * which restarts the demo without touching the schema.
 */
import { prisma } from "../src/lib/prisma";
import { DEMO_USER, LIKED_DEMO_USER, PASSED_DEMO_USER, PROFILES, photoPath } from "./seed-data";

async function main() {
  const reset = process.argv.includes("--reset");

  if (reset) {
    await prisma.match.deleteMany({
      where: { OR: [{ userAId: DEMO_USER.id }, { userBId: DEMO_USER.id }] },
    });
    await prisma.swipe.deleteMany({ where: { swiperId: DEMO_USER.id } });
  }

  const users = [
    { ...DEMO_USER, photo: "/images/profiles/demo_user.svg" },
    ...PROFILES.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      location: p.location,
      bio: p.bio,
      interests: p.interests,
      photo: photoPath(p.id),
    })),
  ];

  for (const user of users) {
    const data = {
      name: user.name,
      age: user.age,
      photo: user.photo,
      bio: user.bio,
      location: user.location,
      interests: JSON.stringify(user.interests),
    };
    await prisma.user.upsert({
      where: { id: user.id },
      update: data,
      create: { id: user.id, ...data },
    });
  }

  const incoming = [
    ...LIKED_DEMO_USER.map((id) => ({ id, action: "LIKE" })),
    ...PASSED_DEMO_USER.map((id) => ({ id, action: "PASS" })),
  ];

  for (const { id, action } of incoming) {
    await prisma.swipe.upsert({
      where: { swiperId_targetUserId: { swiperId: id, targetUserId: DEMO_USER.id } },
      update: {},
      create: { swiperId: id, targetUserId: DEMO_USER.id, action },
    });
  }

  const [userCount, swipeCount] = await Promise.all([prisma.user.count(), prisma.swipe.count()]);
  console.log(
    `Seeded ${userCount} users (${PROFILES.length} discoverable) and ${swipeCount} swipes` +
      (reset ? " after resetting demo activity." : "."),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
