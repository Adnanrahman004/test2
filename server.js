const express = require("express");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();

app.use(express.json());

// ---------- Auth Middleware ----------
function authMiddleware(req, res, next) {
  const apiKey = req.headers["x-api-key"];
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return res
      .status(401)
      .json({ error: "Unauthorized: invalid or missing API key" });
  }
  next();
}

// ---------- POST /events ----------
app.post("/events", authMiddleware, async (req, res) => {
  try {
    const { title, location, eventDate, organizer } = req.body;

    if (!title || !location || !eventDate || !organizer) {
      return res.status(400).json({
        error: "Missing required fields: title, location, eventDate, organizer",
      });
    }

    const parsedDate = new Date(eventDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({ error: "Invalid eventDate format" });
    }

    const event = await prisma.event.create({
      data: {
        title,
        location,
        eventDate: parsedDate,
        organizer,
      },
    });

    return res.status(201).json(event);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Something went wrong while creating the event" });
  }
});

// ---------- GET /events (with optional ?location=) ----------
app.get("/events", async (req, res) => {
  try {
    const { location } = req.query;

    const events = await prisma.event.findMany({
      where: location
        ? { location: { equals: location, mode: "insensitive" } }
        : {},
      orderBy: { eventDate: "asc" },
    });

    return res.status(200).json(events);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Something went wrong while fetching events" });
  }
});

// ---------- GET /events/:id ----------
app.get("/events/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);

    if (isNaN(id)) {
      return res.status(400).json({ error: "Invalid event id" });
    }

    const event = await prisma.event.findUnique({ where: { id } });

    if (!event) {
      return res.status(404).json({ error: "Event not found" });
    }

    return res.status(200).json(event);
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json({ error: "Something went wrong while fetching the event" });
  }
});

// ---------- 404 fallback ----------
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
