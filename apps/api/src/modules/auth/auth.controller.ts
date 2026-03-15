import { z } from "zod";

import { loginUser, registerUser } from "./auth.service.js";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export async function registerHandler(request, reply) {
  const parsed = registerSchema.parse(request.body);
  const input = {
    name: parsed.name,
    email: parsed.email,
    password: parsed.password
  };

  const existingUser = await registerUser(input).catch((error) => {
    if (error.code === "P2002") {
      return null;
    }

    throw error;
  });

  if (!existingUser) {
    return reply.code(409).send({
      error: "email_already_in_use"
    });
  }

  return reply.code(201).send({
    user: {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email
    }
  });
}

export async function loginHandler(request, reply) {
  const parsed = loginSchema.parse(request.body);
  const input = {
    email: parsed.email,
    password: parsed.password
  };
  const user = await loginUser(input);

  if (!user) {
    return reply.code(401).send({
      error: "invalid_credentials"
    });
  }

  const token = request.server.jwt.sign({
    userId: user.id,
    email: user.email
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    }
  };
}
