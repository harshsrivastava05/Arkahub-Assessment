# EnergyGrid Data Aggregator

This project contains a solution for the EnergyGrid Data Aggregator assignment. It consists of a **Mock API Server** and a **Client Aggregator**.

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- npm

### 1. Setup & Install
Open a terminal in the project root and install dependencies:
```bash
npm install
```

### 2. Start the Mock Server
Start the server in one terminal window. It will run on `http://localhost:3000`.
```bash
node server.js
```
*You should see:*
> ⚡ EnergyGrid Mock API running on port 3000

### 3. Run the Aggregator
Open a **new** terminal window and run the client script:
```bash
node aggregator.js
```
*This will:*
1. Generate 500 dummy serial numbers.
2. Fetch data in batches of 10.
3. Respect the 1 req/sec rate limit.
4. Save the final results to `aggregator_results.json`.

---

## 🔄 Application Flow

The following diagram illustrates how the Aggregator Client interacts with the Mock API to fetch data while respecting strict constraints.

```mermaid
sequenceDiagram
    participant C as Aggregator Client
    participant S as Mock Server

    Note over C: Generate 500 Serial Numbers
    Note over C: Split into 50 Batches (10 items each)

    loop For Each Batch
        C->>C: Generate Timestamp
        C->>C: Calculate Signature MD5(URL+Token+Time)
        
        C->>S: POST /device/real/query (Batch, Header: Sig, TS)
        
        alt Valid Request
            S-->>C: 200 OK (Data for 10 devices)
        else Rate Limit Exceeded
            S-->>C: 429 Too Many Requests
            C->>C: Wait 2s (Backoff)
            C->>S: Retry POST
        end

        Note over C: Wait 1.1s (Rate Limit Enforcement)
    end

    C->>C: Aggregate All Results
    C->>C: Save to aggregator_results.json
```

## 🛠️ Configuration

- **Rate Limit**: Enforced at ~1.1s delay between batch requests.
- **Batch Size**: 10 items per request (API limit).
- **Retries**: Automatically retries on `429` or network errors.

## 📂 Project Structure

- `server.js` - The Mock API server.
- `aggregator.js` - The client solution script.
- `aggregator_results.json` - Output file containing fetched data.
- `package.json` - Project dependencies (`express` for server, `axios` for client).
