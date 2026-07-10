# GrowEasy AI CSV Importer

An intelligent, AI-powered CSV importing tool built for the GrowEasy Software Developer assignment. 

This application solves the classic "column mapping" problem. Instead of forcing users to manually map columns from arbitrary CSV files (like Facebook Lead exports, Google Ads sheets, or manual trackers) to a strict CRM database schema, this tool uses Large Language Models (LLMs) to automatically understand the context of the data and map it instantly.

## 🚀 Live Demo & Submission Details
- **Position Applied For**: Software Developer (Intern / Full-Time)
- **Hosted URL**: [Insert your hosted URL here]
- **GitHub Repository**: [Insert your GitHub URL here]

## ✨ Standout Features (Beyond Requirements)
While building the core requirements, I added several "product-minded" features to make this a production-ready tool:
1. **Editable Results Grid**: AI isn't always 100% perfect. Users can click and edit any cell in the results table to fix mapping issues *before* finalizing the import.
2. **Instant Download**: Added buttons to instantly export the standardized AI-mapped data as a clean CSV or JSON file.
3. **Data Quality Dashboard**: Provides immediate analytics on the imported batch, showing Total Processed, High Quality Leads (%), and Data Completeness.
4. **Premium UI/UX**: Built with a sleek dark-mode glassmorphism aesthetic. Features an AI-themed skeleton loader during processing and a confetti micro-animation upon success.

## 🛠 Tech Stack & Architecture
I deliberately chose a lightweight, dependency-free frontend to demonstrate strong core web fundamentals:
- **Frontend**: Vanilla HTML5, CSS3, and JavaScript (ES6+).
- **Backend**: Node.js & Express.js.
- **CSV Parsing**: `papaparse` (Frontend for preview) and `multer` + `papaparse` (Backend for processing).
- **AI Integration**: OpenAI SDK utilizing **Groq** (`llama-3.3-70b-versatile`) for blazing-fast inference and structuring.

## 🧠 How the AI Extraction Works
1. The backend parses the CSV into a raw JSON array.
2. The data is grouped into smaller batches to prevent context-window overflow.
3. The LLM is provided with a strict system prompt containing the required GrowEasy CRM Schema and exact ENUM rules for `crm_status` and `data_source`.
4. The LLM intelligently infers that a column named "Phone Number" or "Contact" should map to `mobile_without_country_code`, formats the data, and returns a strictly typed JSON array.

## 💻 Local Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd GrowEasy
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env` file in the root directory and add your Groq API Key:
   ```env
   GROQ_API_KEY=your_groq_api_key_here
   PORT=3000
   ```

4. **Run the Server**
   ```bash
   npm start
   # or node server.js
   ```

5. **Test the Application**
   Open `http://localhost:3000` in your browser. You can use the included `sample_leads.csv` or `facebook_leads_export.csv` files to test the AI mapping capabilities.

## 📝 License
This project was built for the GrowEasy assignment evaluation.
