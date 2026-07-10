const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const csvParserService = require('./services/csvParser');
const aiExtractorService = require('./services/aiExtractor');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configure Multer for file uploads (memory storage)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// API Endpoints
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded.' });
        }

        // 1. Parse CSV
        const rawRecords = await csvParserService.parseCSVBuffer(req.file.buffer);

        // 2. Extract with AI (Groq via OpenAI SDK)
        const extractedRecords = await aiExtractorService.extractCRMData(rawRecords);

        // 3. Separate successful and skipped records
        const success = [];
        const skipped = [];
        
        extractedRecords.forEach(record => {
            // Very simple validation check: if we got a name or email, it's a success
            if (record.name || record.email) {
                success.push(record);
            } else {
                skipped.push(record);
            }
        });

        res.json({
            success: true,
            data: {
                totalImported: success.length,
                totalSkipped: skipped.length,
                successRecords: success,
                skippedRecords: skipped
            }
        });

    } catch (error) {
        console.error('Error processing upload:', error);
        res.status(500).json({ error: 'Failed to process CSV file.' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
