// server.js
const express = require("express");
const axios = require("axios");
const cron = require("node-cron");
require("dotenv").config();

const app = express();
app.use(express.json());

// ENV VARIABLES
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const LINKEDIN_ACCESS_TOKEN = process.env.LINKEDIN_ACCESS_TOKEN;
const FACEBOOK_PAGE_ACCESS_TOKEN = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
const FACEBOOK_PAGE_ID = process.env.FACEBOOK_PAGE_ID;

// פונקציה שמבקש מ-OpenAI תוכן שיווקי
async function generatePost() {
  try {
    const prompt = `
      כתוב פוסט שיווקי קצר לעסק שלי בתחום פיתוח אתרים ואפליקציות
      כולל שילוב AI, בשפה מקצועית אך נגישה
    `;
    const response = await axios.post(
      "https://api.openai.com/v1/chat/completions",
      {
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 300
      },
      {
        headers: { Authorization: `Bearer ${OPENAI_API_KEY}` }
      }
    );

    const postContent = response.data.choices[0].message.content.trim();
    return postContent;
  } catch (err) {
    console.error("Error generating post:", err.response?.data || err.message);
    return null;
  }
}

// פונקציה לפרסום ב-LinkedIn
async function postToLinkedIn(content) {
  try {
    await axios.post(
      "https://api.linkedin.com/v2/ugcPosts",
      {
        author: "urn:li:person:YOUR_PERSON_URN", // החלף ב-URN של הפרופיל שלך
        lifecycleState: "PUBLISHED",
        specificContent: {
          "com.linkedin.ugc.ShareContent": {
            shareCommentary: { text: content },
            shareMediaCategory: "NONE"
          }
        },
        visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" }
      },
      { headers: { Authorization: `Bearer ${LINKEDIN_ACCESS_TOKEN}`, "X-Restli-Protocol-Version": "2.0.0" } }
    );
    console.log("Posted to LinkedIn successfully!");
  } catch (err) {
    console.error("LinkedIn post error:", err.response?.data || err.message);
  }
}

// פונקציה לפרסום בפייסבוק (Page בלבד)
async function postToFacebook(content) {
  try {
    await axios.post(
      `https://graph.facebook.com/${FACEBOOK_PAGE_ID}/feed`,
      { message: content, access_token: FACEBOOK_PAGE_ACCESS_TOKEN }
    );
    console.log("Posted to Facebook successfully!");
  } catch (err) {
    console.error("Facebook post error:", err.response?.data || err.message);
  }
}

// קרון להרצת כל 4 שעות
cron.schedule("0 */4 * * *", async () => {
  console.log("Generating post...");
  const content = await generatePost();
  if (content) {
    await postToLinkedIn(content);
    await postToFacebook(content);
  }
});

app.get("/", (req, res) => {
  res.send("AI Marketing Server is running.");
});

app.listen(5000, () => console.log("Server running on port 5000"));