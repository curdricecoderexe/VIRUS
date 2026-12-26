"use strict";

const { publicRecap, PUBLIC_METRICS } = require("./recap.service");
const Profile = require("../models/Profile");
const Skill = require("../models/Skill");
const Experience = require("../models/Experience");
const Education = require("../models/Education");
const Achievement = require("../models/Achievement");
const Project = require("../models/Project");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const activity = require("./activity.service");
const { crudService } = require("../utils/crud");

// ── Portfolio item sub-resources (all owner-scoped CRUD) ──
const skills = crudService(Skill, {
  searchFields: ["name", "category"],
  allowedFilters: { category: {}, public: {} },
  defaultSort: "order",
  activity: { create: "skill.added" },
  titleField: "name",
});
const experience = crudService(Experience, {
  searchFields: ["company", "role"],
  allowedFilters: { public: {} },
  defaultSort: "-startDate",
  activity: { create: "experience.added" },
  titleField: "company",
});
const education = crudService(Education, {
  searchFields: ["institution", "degree", "field"],
  allowedFilters: { public: {} },
  defaultSort: "-startDate",
  activity: { create: "education.added" },
  titleField: "institution",
});
const achievements = crudService(Achievement, {
  searchFields: ["title", "issuer"],
  allowedFilters: { public: {} },
  defaultSort: "-date",
  activity: { create: "achievement.added" },
  titleField: "title",
});

// ── Profile ──────────────────────────────────────────────
async function getProfile(userId) {
  let profile = await Profile.findOne({ user: userId });
  if (!profile) profile = await Profile.create({ user: userId });
  const user = await User.findById(userId).select("name email handle");
  return { profile, handle: user?.handle || null };
}

async function updateProfile(userId, data) {
  const { handle, recap, ...profileData } = data;
  // Merge recap settings field by field so a partial save can't wipe the rest.
  if (recap) {
    for (const [k, v] of Object.entries(recap)) {
      if (k === "metrics") profileData["recap.metrics"] = v.filter((m) => PUBLIC_METRICS.includes(m));
      else if (k === "tz") profileData["recap.tz"] = safeTz(v);
      else profileData[`recap.${k}`] = v;
    }
  }
  const profile = await Profile.findOneAndUpdate(
    { user: userId },
    { $set: profileData },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  let handleValue;
  if (handle !== undefined) {
    handleValue = await setHandle(userId, handle);
  } else {
    handleValue = (await User.findById(userId).select("handle"))?.handle || null;
  }

  await activity.record({
    user: userId,
    type: "profile.updated",
    entityType: "Profile",
    entityId: profile._id,
    title: "Profile updated",
  });
  return { profile, handle: handleValue };
}

async function setHandle(userId, raw) {
  const handle = String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]/g, "");
  if (handle && (handle.length < 3 || handle.length > 30)) {
    throw ApiError.badRequest("Handle must be 3–30 characters (a–z, 0–9, -)");
  }
  if (handle) {
    const taken = await User.exists({ handle, _id: { $ne: userId } });
    if (taken) throw ApiError.conflict("That handle is taken");
  }
  await User.updateOne(
    { _id: userId },
    handle ? { $set: { handle } } : { $unset: { handle: 1 } }
  );
  return handle || null;
}

// ── Public portfolio assembly ────────────────────────────
async function publicPortfolio(handle) {
  const user = await User.findOne({ handle: String(handle).toLowerCase() }).select(
    "_id name handle"
  );
  if (!user) throw ApiError.notFound("Portfolio not found");

  const profile = await Profile.findOne({ user: user._id });
  if (!profile || !profile.published) {
    throw ApiError.notFound("Portfolio not found");
  }

  const v = profile.visibility;
  const pub = { user: user._id, public: true };

  const [skillList, expList, eduList, achList, projList] = await Promise.all([
    v.skills ? Skill.find(pub).sort({ order: 1, name: 1 }) : [],
    v.experience ? Experience.find(pub).sort({ startDate: -1 }) : [],
    v.education ? Education.find(pub).sort({ startDate: -1 }) : [],
    v.achievements ? Achievement.find(pub).sort({ date: -1 }) : [],
    v.projects
      ? Project.find(pub).sort({ featured: -1, order: 1, updatedAt: -1 })
      : [],
  ]);

  let recap = null;
  if (profile.recap?.enabled) {
    try {
      recap = await publicRecap(user._id, profile.recap, safeTz(profile.recap.tz));
      if (recap) recap.style = profile.recap.style || "cards";
    } catch {
      recap = null; // never let stats break the portfolio
    }
  }

  return {
    handle: user.handle,
    name: profile.displayName || user.name,
    recap,
    headline: profile.headline,
    avatarUrl: profile.avatarUrl,
    bio: v.bio ? profile.bio : "",
    location: v.location ? profile.location : "",
    email: v.email ? profile.publicEmail : "",
    website: v.website ? profile.website : "",
    socials: v.socials ? profile.socials : [],
    resumeUrl: v.resume ? profile.resumeUrl : "",
    skills: skillList,
    experience: expList,
    education: eduList,
    achievements: achList,
    projects: projList.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      technologies: p.technologies,
      repoUrl: p.repoUrl,
      deployUrl: p.deployUrl,
      images: p.images,
      status: p.status,
      startDate: p.startDate,
      endDate: p.endDate,
      featured: p.featured,
      color: p.color,
      notes: p.notes,
    })),
  };
}

function safeTz(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

module.exports = {
  getProfile,
  updateProfile,
  setHandle,
  publicPortfolio,
  skills,
  experience,
  education,
  achievements,
};
