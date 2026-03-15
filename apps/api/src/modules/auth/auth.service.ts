import bcrypt from "bcryptjs";

import { prisma } from "../../lib/prisma.js";

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
}) {
  const passwordHash = await bcrypt.hash(input.password, 10);

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash
    }
  });
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email.toLowerCase()
    }
  });

  if (!user) {
    return null;
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);

  if (!valid) {
    return null;
  }

  return user;
}
