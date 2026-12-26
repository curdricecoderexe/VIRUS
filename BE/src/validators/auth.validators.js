"use strict";

const { z } = require("zod");

const email = z.string().trim().toLowerCase().email("Enter a valid email");
const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(200, "That's too long");
const code = z
  .string()
  .trim()
  .min(6, "Enter your 6-digit code or a backup code")
  .max(20);

const register = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  email,
  password,
});

const login = z.object({ email, password: z.string().min(1, "Password is required") });

const login2fa = z.object({
  mfaToken: z.string().min(10),
  code,
});

const changePassword = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: password,
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different",
    path: ["newPassword"],
  });

const recoveryRequest = z.object({ email });

const recoveryReset = z.object({
  token: z.string().min(10),
  email,
  newPassword: password,
});

const mfaEnable = z.object({ code });
const mfaDisable = z.object({
  password: z.string().min(1, "Password is required"),
  code,
});

module.exports = {
  register,
  login,
  login2fa,
  changePassword,
  recoveryRequest,
  recoveryReset,
  mfaEnable,
  mfaDisable,
};
