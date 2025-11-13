  const express = require("express");
  const axios = require("axios");
  const dotenv = require("dotenv");
  const cors = require("cors");
  const path = require("path");

  // Load .env from backend folder
  dotenv.config({ path: path.join(__dirname, ".env") });

  const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
  if (!PAYSTACK_SECRET_KEY) {
    console.error("❌ Missing PAYSTACK_SECRET_KEY in .env");
    process.exit(1);
  }

  const app = express();
  app.use(cors());
  app.use(express.json());

  const PORT = process.env.PORT || 3000;

  // Paystack payment initialization
  app.post("/paystack/init", async (req, res) => {
    try {
      const { email, amount } = req.body;

      if (!email || !amount) {
        return res.status(400).json({ error: "Email and amount are required" });
      }

  const response = await axios.post(
    "https://api.paystack.co/transaction/initialize",
    {
      email,
      amount: amount * 1, // Paystack expects amount in kobo
      callback_url: "http://192.168.151.69:3000/payment/callback" // or your ngrok/public URL
    },
    {
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json"
      }
    }
  );


      res.status(200).json(response.data);
    } catch (error) {
      console.error("Payment Initialization Failed:", error.response?.data || error.message);
      res.status(500).json({
        error: error.response?.data || "Internal Server Error"
      });
    }
  });

  // Root route
  app.get("/", (req, res) => {
    res.send("✅ Paystack Backend is running");
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Paystack server running on http://192.168.151.69:${PORT}`);
  });

