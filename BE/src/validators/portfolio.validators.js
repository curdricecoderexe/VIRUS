"use strict";

const { z } = require("zod");

const url = z.string().trim().max(500).optional().or(z.literal(""));
const dateish = z.string().max(40).optional().or(z.literal("")).or(z.null());

const social = z.object({
  label: z.string().trim().max(40),
  url: z.string().trim().max(500),
});

const profileUpdate = z.object({
  displayName: z.string().trim().max(120).optional(),
  headline: z.string().trim().max(160).optional(),
  bio: z.string().max(5000).optional(),
  avatarUrl: url,
  location: z.string().trim().max(120).optional(),
  publicEmail: z.string().trim().max(160).optional().or(z.literal("")),
  website: url,
  socials: z.array(social).max(12).optional(),
  resumeUrl: url,
  published: z.boolean().optional(),
  recap: z
    .object({
      enabled: z.boolean().optional(),
      title: z.string().trim().max(120).optional(),
      subtitle: z.string().trim().max(300).optional(),
      periods: z.array(z.enum(["day", "week", "month", "year"])).max(4).optional(),
      metrics: z.array(z.string().max(40)).max(12).optional(),
      style: z.enum(["cards", "bars", "minimal"]).optional(),
      tz: z.string().max(64).optional(),
    })
    .optional(),
  handle: z.string().trim().max(30).optional().or(z.literal("")),
  visibility: z
    .object({
      bio: z.boolean(),
      location: z.boolean(),
      email: z.boolean(),
      website: z.boolean(),
      socials: z.boolean(),
      resume: z.boolean(),
      skills: z.boolean(),
      experience: z.boolean(),
      education: z.boolean(),
      projects: z.boolean(),
      achievements: z.boolean(),
    })
    .partial()
    .optional(),
});

const skillCreate = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.string().trim().max(60).optional(),
  level: z.coerce.number().int().min(1).max(5).optional(),
  years: z.coerce.number().min(0).max(80).optional(),
  projects: z.array(z.string().regex(/^[a-f\d]{24}$/i)).optional(),
  public: z.boolean().optional(),
  order: z.number().int().optional(),
});
const skillUpdate = skillCreate.partial();

const experienceCreate = z.object({
  company: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  location: z.string().trim().max(120).optional(),
  startDate: dateish,
  endDate: dateish,
  current: z.boolean().optional(),
  description: z.string().max(5000).optional(),
  technologies: z.array(z.string().trim().max(40)).max(40).optional(),
  public: z.boolean().optional(),
  order: z.number().int().optional(),
});
const experienceUpdate = experienceCreate.partial();

const educationCreate = z.object({
  institution: z.string().trim().min(1).max(160),
  degree: z.string().trim().max(120).optional(),
  field: z.string().trim().max(120).optional(),
  startDate: dateish,
  endDate: dateish,
  current: z.boolean().optional(),
  description: z.string().max(5000).optional(),
  public: z.boolean().optional(),
  order: z.number().int().optional(),
});
const educationUpdate = educationCreate.partial();

const achievementCreate = z.object({
  title: z.string().trim().min(1).max(160),
  issuer: z.string().trim().max(120).optional(),
  description: z.string().max(5000).optional(),
  date: dateish,
  url,
  certificateUrl: url,
  public: z.boolean().optional(),
  order: z.number().int().optional(),
});
const achievementUpdate = achievementCreate.partial();

const handleParam = z.object({
  handle: z.string().trim().min(1).max(30),
});

module.exports = {
  profileUpdate,
  skillCreate,
  skillUpdate,
  experienceCreate,
  experienceUpdate,
  educationCreate,
  educationUpdate,
  achievementCreate,
  achievementUpdate,
  handleParam,
};
