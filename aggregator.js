const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');

const API_URL = 'http://localhost:3000/device/real/query';
const SECRET_TOKEN = 'interview_token_123';
const BATCH_SIZE = 10;
const TOTAL_DEVICES = 500;
const RATE_LIMIT_DELAY_MS = 1100;

function generateSerialNumbers() {
    const sns = [];
    for (let i = 0; i < TOTAL_DEVICES; i++) {
        sns.push(`SN-${String(i).padStart(3, '0')}`);
    }
    return sns;
}
function generateSignature(urlPath, timestamp) {
    const data = urlPath + SECRET_TOKEN + timestamp;
    return crypto.createHash('md5').update(data).digest('hex');
}
function chunkArray(array, size) {
    const result = [];
    for (let i = 0; i < array.length; i += size) {
        result.push(array.slice(i, i + size));
    }
    return result;
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchBatch(snList, retryCount = 0) {
    const timestamp = Date.now().toString();
    const urlPath = '/device/real/query';
    const signature = generateSignature(urlPath, timestamp);

    try {
        const response = await axios.post(
            API_URL,
            { sn_list: snList },
            {
                headers: {
                    'signature': signature,
                    'timestamp': timestamp,
                    'Content-Type': 'application/json'
                }
            }
        );
        return response.data.data;
    } catch (error) {
        if (error.response && error.response.status === 429) {
            console.warn(`[429] Rate limit hit. Retrying batch in 2s... (Attempt ${retryCount + 1})`);
            await sleep(2000);
            return fetchBatch(snList, retryCount + 1);
        } else {
            console.error(`[Error] Failed to fetch batch: ${error.message}`);
            if (retryCount < 3) {
                console.log(`[Retry] Retrying network error... (Attempt ${retryCount + 1})`);
                await sleep(1000);
                return fetchBatch(snList, retryCount + 1);
            }
            return [];
        }
    }
}

async function main() {
    console.log("Starting EnergyGrid Data Aggregator...");

    // Generate SNs
    const allSNs = generateSerialNumbers();
    console.log(`Generated ${allSNs.length} Serial Numbers.`);

    // Batch them
    const batches = chunkArray(allSNs, BATCH_SIZE);
    console.log(`Split into ${batches.length} batches of ${BATCH_SIZE}.`);

    const allResults = [];
    const startTime = Date.now();

    for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];

        // Fetch data
        console.log(`Fetching batch ${i + 1}/${batches.length}...`);
        try {
            const results = await fetchBatch(batch);

            if (results && Array.isArray(results)) {
                allResults.push(...results);
                console.log(`Batch ${i + 1} done. Got ${results.length} records.`);
            } else {
                console.error(`Batch ${i + 1} returned invalid results:`, results);
            }
        } catch (e) {
            console.error(`Error in batch ${i + 1}:`, e);
        }

        if (i < batches.length - 1) {
            await sleep(RATE_LIMIT_DELAY_MS);
        }
    }

    const duration = (Date.now() - startTime) / 1000;
    console.log(`\nAll done! Fetched ${allResults.length} records in ${duration.toFixed(2)}s.`);

    const outputFile = 'aggregator_results.json';
    fs.writeFileSync(outputFile, JSON.stringify(allResults, null, 2));
    console.log(`Results saved to ${outputFile}`);
}

main().catch(err => console.error("Fatal Error:", err));
