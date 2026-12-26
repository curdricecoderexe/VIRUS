"use strict";

/**
 * Migrates the static portfolio site's hardcoded content
 * (project/src/components/*.tsx) into the PersonalOS portfolio module, so the
 * public portfolio API (GET /api/portfolio/public/:handle) has real data to
 * serve instead of the site's old baked-in arrays. Idempotent per section —
 * safe to re-run; each section skips itself if it already has documents.
 *
 * Project.notes carries a small JSON blob of fields the shared Project model
 * doesn't have a column for (multiple GitHub links, live-demo links, bullet
 * highlights, category, a human duration string) — the portfolio site's own
 * fetch layer parses it back out. Nothing else reads that field, so this
 * doesn't touch the Project-management feature's contract.
 *
 *   npm --prefix BE run seed:portfolio
 */

const { connectDB, disconnectDB } = require("../config/db");
const logger = require("../utils/logger");
const User = require("../models/User");
const Skill = require("../models/Skill");
const Experience = require("../models/Experience");
const Education = require("../models/Education");
const Achievement = require("../models/Achievement");
const portfolioService = require("../services/portfolio.service");
const projectService = require("../services/project.service");

const HANDLE = "sriram";

async function seedProfile(ownerId) {
  await portfolioService.updateProfile(ownerId, {
    handle: HANDLE,
    displayName: "Sriram P",
    headline: "MERN Stack Developer",
    bio:
      "Motivated MERN Stack Developer with hands-on experience in building full-stack web applications using React.js, Node.js, Express.js, and MongoDB. Skilled in Java and C for problem-solving, with a strong foundation in data structures and backend optimization.\n\n" +
      "Proven ability to integrate APIs, develop secure solutions, and collaborate effectively in Agile environments. Passionate about creating innovative web solutions that deliver exceptional user experiences.",
    location: "Chennai, India",
    publicEmail: "sriramofficial.sit@gmail.com",
    website: "",
    socials: [
      { label: "GitHub", url: "https://github.com/Sriramofficialsit" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/sriramofficialsit/" },
      { label: "WhatsApp", url: "https://wa.me/918248402704" },
    ],
    resumeUrl:
      "https://drive.google.com/file/d/14pKVo_lgpB8eBQTgJ7J21WdcP6w624Bg/view?usp=sharing",
    published: true,
    visibility: {
      bio: true,
      location: true,
      email: true,
      website: true,
      socials: true,
      resume: true,
      skills: true,
      experience: true,
      education: true,
      projects: true,
      achievements: true,
    },
  });
  logger.info(`Profile published at handle "${HANDLE}"`);
}

async function seedSkills(ownerId) {
  if (await Skill.exists({ user: ownerId })) {
    logger.info("Skills already present — skipping skill seed");
    return;
  }
  const level = (pct) => Math.max(1, Math.min(5, Math.round(pct / 20)));
  const categories = [
    {
      title: "Frontend Development",
      skills: [
        ["React.js", 90],
        ["JavaScript", 85],
        ["HTML/CSS", 92],
        ["Tailwind CSS", 88],
      ],
    },
    {
      title: "Backend Development",
      skills: [
        ["Node.js", 85],
        ["Express.js", 80],
        ["MongoDB", 82],
        ["REST APIs", 88],
      ],
    },
    {
      title: "Programming Languages",
      skills: [
        ["Java", 85],
        ["C", 80],
        ["TypeScript", 78],
        ["Python", 75],
      ],
    },
    {
      title: "Tools & Technologies",
      skills: [
        ["Git/GitHub", 88],
        ["Docker", 70],
        ["Figma", 82],
        ["Agile", 85],
      ],
    },
  ];
  let order = 0;
  let count = 0;
  for (const cat of categories) {
    for (const [name, pct] of cat.skills) {
      await portfolioService.skills.create(ownerId, {
        name,
        category: cat.title,
        level: level(pct),
        order: order++,
      });
      count++;
    }
  }
  const extras = ["Stripe", "Razorpay", "Netlify", "Render", "Gmail API", "Framer Motion", "MySQL"];
  for (const name of extras) {
    await portfolioService.skills.create(ownerId, {
      name,
      category: "Additional Technologies",
      level: 3,
      order: order++,
    });
    count++;
  }
  logger.info(`Seeded ${count} skills`);
}

async function seedExperience(ownerId) {
  if (await Experience.exists({ user: ownerId })) {
    logger.info("Experience already present — skipping experience seed");
    return;
  }
  const withBullets = (desc, list) => [desc, "", ...list.map((a) => `• ${a}`)].join("\n");

  await portfolioService.experience.create(ownerId, {
    company: "Hebesec Technologies Private Ltd",
    role: "MERN Stack Developer",
    location: "",
    startDate: new Date(2026, 8, 1),
    current: true,
    description: "Full-time",
    technologies: ["MongoDB", "Express.js", "React.js", "Node.js"],
    order: 0,
  });

  await portfolioService.experience.create(ownerId, {
    company: "HEBESEC Pvt. Ltd",
    role: "MERN Stack Intern",
    location: "Chennai, India",
    startDate: new Date(2025, 0, 1),
    endDate: new Date(2025, 3, 1),
    current: false,
    description: withBullets("Company involved in software development and IT solutions", [
      "Developed scalable web applications for the real-world product VMTool using the MERN stack",
      "Optimized backend logic to improve API response efficiency by 15%",
      "Reduced page load time by 10% through code optimization and performance tuning",
      "Collaborated within an Agile development team, contributing to daily standups and sprint planning",
    ]),
    technologies: ["MongoDB", "Express.js", "React.js", "Node.js", "Agile"],
    order: 1,
  });

  await portfolioService.experience.create(ownerId, {
    company: "NitroWare Technologies Pvt. Ltd.",
    role: "Full-Stack Intern",
    location: "Coimbatore, India",
    startDate: new Date(2024, 4, 1),
    endDate: new Date(2024, 5, 1),
    current: false,
    description: withBullets("Tech company specializing in web development and IT services", [
      "Developed a complete e-commerce website from scratch using React.js, Node.js and MongoDB",
      "Enhanced user engagement by 20% with responsive front-end components",
      "Created seamless performance across devices for over 5,000 users",
      "Built and integrated RESTful APIs to handle CRUD operations",
      "Improved database efficiency by 20% using MongoDB and MySQL",
    ]),
    technologies: ["React.js", "Node.js", "MongoDB", "MySQL", "Tailwind CSS", "REST APIs"],
    order: 2,
  });
  logger.info("Seeded 3 experience entries");
}

async function seedEducation(ownerId) {
  if (await Education.exists({ user: ownerId })) {
    logger.info("Education already present — skipping education seed");
    return;
  }
  await portfolioService.education.create(ownerId, {
    institution: "Sri Sairam Institute Of Technology",
    degree: "Bachelor of Technology (B.Tech)",
    field: "",
    startDate: new Date(2022, 7, 1),
    endDate: new Date(2026, 4, 1),
    current: false,
    description: "Chennai, India",
    order: 0,
  });
  logger.info("Seeded 1 education entry");
}

async function seedAchievements(ownerId) {
  if (await Achievement.exists({ user: ownerId })) {
    logger.info("Achievements already present — skipping achievement seed");
    return;
  }
  const certs = [
    "JavaScript",
    "Advanced JavaScript",
    "HTML & CSS",
    "React",
    "Node.js",
    "Databases",
    "MERN Stack",
  ];
  let order = 0;
  for (const title of certs) {
    await portfolioService.achievements.create(ownerId, { title, order: order++ });
  }
  logger.info(`Seeded ${certs.length} certifications`);
}

async function seedProjects(ownerId) {
  const Project = projectService.Model;
  const marker = "Go Rental – Full-Featured Vehicle Rental Platform";
  if (await Project.exists({ user: ownerId, name: marker })) {
    logger.info("Portfolio showcase projects already present — skipping project seed");
    return;
  }

  await projectService.create(ownerId, {
    name: marker,
    description:
      "A comprehensive MERN stack vehicle rental system designed for real-world usage. It includes dedicated dashboards for Customers (browse & book vehicles), Renters/Owners (list and manage their cars), and Admin (full control over platform). Features include multi-day bookings with real-time availability, automatic ticket/invoice generation upon payment, Razorpay integration for secure transactions, detailed booking history (upcoming, ongoing, completed, cancelled), analytical graphs (revenue, bookings, popular vehicles), complete CRUD for vehicles/users/bookings, role-based authentication, and smooth animations throughout the app.",
    status: "COMPLETED",
    technologies: [
      "React.js",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Tailwind CSS",
      "Razorpay",
      "Framer Motion & other animation libraries",
    ],
    repoUrl: "https://github.com/Sriramofficialsit/FE_GO_RENTAL",
    deployUrl: "https://go-rental-user.netlify.app/",
    featured: true,
    public: true,
    color: "#4f8cff",
    order: 0,
    notes: JSON.stringify({
      category: "Personal",
      duration: "Apr 2024 – Jun 2025",
      githubFeUrl: "https://github.com/Sriramofficialsit/FE_GO_RENTAL",
      githubBeUrl: "https://github.com/Sriramofficialsit/BE-GO_RENTAL",
      liveUrls: [{ label: "Live Demo", url: "https://go-rental-user.netlify.app/" }],
      highlights: [
        "Multi-role authentication: Customer, Renter/Owner, Admin dashboards",
        "Advanced booking engine with date-range selection & availability checker",
        "Razorpay payment gateway + automatic ticket generation & email/SMS support",
        "Analytical dashboard with charts for revenue, bookings & vehicle performance",
        "Full CRUD operations on vehicles, users, bookings, and reviews",
        "Responsive design with smooth page transitions and micro-animations",
      ],
      credentialsNote:
        "Demo Credentials : Admin → email: admin@gmail.com / password: Welcome@123 | renter → email: renter@gmail.com / password: Welcome@123 | user → email: user@gmail.com / password: Welcome@123",
    }),
  });

  await projectService.create(ownerId, {
    name: "Project Management Portal – End-to-End Task and Progress Tracker",
    description:
      "A full-featured project management platform built with the PERN stack (PostgreSQL, Express.js, React.js, Node.js) for efficient task assignment, progress tracking, and complete project oversight. Integrated with Clerk for seamless authentication, Ingest for enhanced data handling, and Neon DB for scalable database management. Users can create projects, assign tasks, monitor progress in real-time, update statuses, and view analytics. Supports role-based access, collaborative workflows, and secure login via Google accounts. Ideal for teams managing multiple projects with a focus on productivity and transparency.",
    status: "COMPLETED",
    technologies: ["React.js", "Node.js", "Express.js", "PostgreSQL", "Clerk", "Ingest", "Neon DB"],
    repoUrl: "https://github.com/Sriramofficialsit/Project_management_FE",
    deployUrl: "https://project-mgm.netlify.app/",
    featured: true,
    public: true,
    color: "#a978ff",
    order: 1,
    notes: JSON.stringify({
      category: "Personal",
      duration: "Jan 2026 – Feb 2026",
      githubFeUrl: "https://github.com/Sriramofficialsit/Project_management_FE",
      githubBeUrl: "https://github.com/Sriramofficialsit/-Project_management_BE",
      liveUrls: [{ label: "Live Demo", url: "https://project-mgm.netlify.app/" }],
      highlights: [
        "End-to-end project management with task creation, assignment, and deadlines",
        "Real-time progress tracking, status updates, and notifications",
        "Role-based authentication and access control using Clerk",
        "Collaborative features for team members to update and comment on tasks",
        "Analytics dashboard for project overviews, timelines, and performance metrics",
        "Scalable backend with PostgreSQL hosted on Neon DB",
        "Responsive design optimized for desktop and mobile use",
      ],
    }),
  });

  await projectService.create(ownerId, {
    name: "Snappy – Real-Time Chat Application",
    description:
      "A modern, real-time chat application built with the MERN stack and Socket.io for instant messaging. Users can register/login, create/join private one-on-one chats or group conversations, send text messages with real-time delivery, see typing indicators, online/offline status, read receipts, and share images. Includes dark/light theme support, responsive design, message search, emoji picker, and secure authentication with JWT. Perfect showcase of real-time bidirectional communication and scalable chat architecture.",
    status: "COMPLETED",
    technologies: [
      "React.js",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Socket.io",
      "Tailwind CSS",
      "JWT Authentication",
      "Framer Motion",
    ],
    repoUrl: "https://github.com/Sriramofficialsit/ChatApp-FE",
    deployUrl: "https://whimsical-marzipan-b10526.netlify.app/",
    featured: true,
    public: true,
    color: "#37c26b",
    order: 2,
    notes: JSON.stringify({
      category: "Personal",
      duration: "Dec 2025 – Feb 2026",
      githubFeUrl: "https://github.com/Sriramofficialsit/ChatApp-FE",
      githubBeUrl: "https://github.com/Sriramofficialsit/ChatApp-BE",
      liveUrls: [{ label: "Live Demo", url: "https://whimsical-marzipan-b10526.netlify.app/" }],
      highlights: [
        "Real-time messaging with Socket.io (instant delivery & typing indicators)",
        "Private 1:1 chats + group conversations support",
        "Online/offline status and last seen indicators",
        "Message read receipts and delivery status",
        "Image upload and preview in chat",
        "Dark/Light theme toggle with persistent preference",
        "Responsive UI optimized for mobile and desktop",
        "Secure JWT-based authentication & protected routes",
        "Message search and emoji reactions support",
      ],
      credentialsNote:
        "Demo Credentials (for testing): User1 → email: user1@gmail.com / password: Welcome@123 | User2 → email: user2@gmail.com / password: Welcome@123",
    }),
  });

  logger.info("Seeded 3 portfolio showcase projects");
}

async function main() {
  await connectDB();

  const owner = await User.findOne({ role: "owner" });
  if (!owner) {
    logger.error("No owner account — run `npm --prefix BE run create:owner` first.");
    process.exit(1);
  }

  await seedProfile(owner.id);
  await seedSkills(owner.id);
  await seedExperience(owner.id);
  await seedEducation(owner.id);
  await seedAchievements(owner.id);
  await seedProjects(owner.id);

  logger.info(`Done. Public portfolio: GET /api/portfolio/public/${HANDLE}`);
  await disconnectDB();
  process.exit(0);
}

main().catch((err) => {
  logger.error({ err }, "seedPortfolio failed");
  process.exit(1);
});
