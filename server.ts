import express, { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Express
const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Google GenAI Server-Side Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// In-Memory Simulated Confluence Knowledge Base
interface RunbookPage {
  page_id: string;
  title: string;
  space_key: string;
  url: string;
  excerpt: string;
  content: string;
  score: number;
}

let runbooksDatabase: RunbookPage[] = [
  {
    page_id: "RB-101",
    title: "PostgreSQL Database Connection Pool Exhaustion Runbook",
    space_key: "OPS",
    url: "https://company.atlassian.net/wiki/spaces/OPS/pages/101/PostgreSQL-ConnPool-Exhaustion",
    excerpt: "Remediation for max_connections reached, hung idle transactions, and PgBouncer scaling.",
    content: "1. Check active connections via `SELECT count(*) FROM pg_stat_activity WHERE state = 'active';`.\n2. Identify long-running idle transactions: `SELECT pid, query, state, age(clock_timestamp(), query_start) FROM pg_stat_activity WHERE state != 'idle' ORDER BY age DESC;`.\n3. Kill dangling connections: `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE age(clock_timestamp(), query_start) > interval '5 minutes';`.\n4. Increase PgBouncer max client connections via kubectl: `kubectl scale deployment/pgbouncer --replicas=4 -n database`.",
    score: 0.98
  },
  {
    page_id: "RB-102",
    title: "Kubernetes Pod OOMKilled & CrashLoopBackOff Triage",
    space_key: "RUNBOOKS",
    url: "https://company.atlassian.net/wiki/spaces/RUNBOOKS/pages/102/K8s-OOMKilled-Triage",
    excerpt: "Steps to diagnose memory leaks, adjust cgroup limits, and inspect pod termination reasons.",
    content: "1. Fetch OOMKilled events: `kubectl get events --sort-by='.metadata.creationTimestamp' -n default | grep OOMKilled`.\n2. Check previous container exit code: `kubectl logs <pod-name> -p --tail=100`.\n3. Temporarily patch memory limits: `kubectl set resources deployment/<app> --limits=memory=2Gi`.\n4. Trigger heap dump generation and capture pprof diagnostics.",
    score: 0.95
  },
  {
    page_id: "RB-103",
    title: "Payment Gateway Timeout & 5xx Cascade Mitigation",
    space_key: "INC",
    url: "https://company.atlassian.net/wiki/spaces/INC/pages/103/Payment-Gateway-Cascade",
    excerpt: "Emergency circuit breaker trip procedures and downstream queue buffering.",
    content: "1. Verify upstream payment provider status at status.stripe.com or bank gateway portal.\n2. Toggle circuit breaker feature flag: `flagsmith set --flag payment_circuit_breaker --value true`.\n3. Redirect payment requests to asynchronous processing queue: `helm upgrade payment-svc ./charts/payment --set queue_fallback=true`.\n4. Notify customer success channel in Slack `#cust-success-alerts`.",
    score: 0.96
  },
  {
    page_id: "RB-104",
    title: "Auth Service JWT Signing & Redis Session Timeout Runbook",
    space_key: "OPS",
    url: "https://company.atlassian.net/wiki/spaces/OPS/pages/104/Auth-Redis-Session",
    excerpt: "Handling authentication service latency, Redis cluster failover, and token verification failures.",
    content: "1. Check Redis cluster memory & CPU: `redis-cli -h redis-auth-cluster info memory`.\n2. Flush evicted key namespaces if memory fragmentation > 1.5.\n3. Failover primary Redis node if un-responsive: `redis-cli cluster failover`.\n4. Verify JWT public key sync across service mesh nodes.",
    score: 0.91
  }
];

// In-memory Cache Stats Simulation
let cacheHits = 14;
let cacheMisses = 3;

// API Routes
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Endpoint: Fetch Python Files for Inspector
app.get("/api/python-files", (_req: Request, res: Response) => {
  try {
    const pythonDir = path.join(process.cwd(), "python_agent");
    if (!fs.existsSync(pythonDir)) {
      return res.status(404).json({ error: "python_agent directory not found" });
    }

    const fileNames = ["config.py", "confluence_client.py", "channel_agent.py", "master_agent.py", "main.py", "requirements.txt"];
    const filesData: Record<string, string> = {};

    for (const fileName of fileNames) {
      const filePath = path.join(pythonDir, fileName);
      if (fs.existsSync(filePath)) {
        filesData[fileName] = fs.readFileSync(filePath, "utf-8");
      }
    }

    res.json({ files: filesData });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint: Fetch Confluence Runbook Pages & Cache Stats
app.get("/api/confluence/pages", (_req: Request, res: Response) => {
  res.json({
    pages: runbooksDatabase,
    cache_stats: {
      size: runbooksDatabase.length,
      maxsize: 500,
      hits: cacheHits,
      misses: cacheMisses,
      ttl_seconds: 900
    }
  });
});

// Endpoint: Add or update a Confluence Runbook Page
app.post("/api/confluence/pages", (req: Request, res: Response) => {
  const { title, space_key, excerpt, content } = req.body;
  const newPage: RunbookPage = {
    page_id: `RB-${100 + runbooksDatabase.length + 1}`,
    title: title || "New Incident Runbook",
    space_key: space_key || "OPS",
    url: `https://company.atlassian.net/wiki/spaces/${space_key || "OPS"}/pages/${100 + runbooksDatabase.length + 1}`,
    excerpt: excerpt || "Incident remediation procedures.",
    content: content || "1. Inspect logs.\n2. Verify health check.\n3. Restart service.",
    score: 0.95
  };
  runbooksDatabase.unshift(newPage);
  res.json({ message: "Runbook created successfully", page: newPage });
});

// Endpoint: Evaluate Alert via Gemini AI Channel Agent Engine
app.post("/api/evaluate-alert", async (req: Request, res: Response) => {
  try {
    const { alert_id, channel_id, channel_name, domain, raw_text, event_time } = req.body;

    // Simulate Confluence Search lookup and cache logic
    const matchedRunbook = runbooksDatabase.find(rb =>
      rb.title.toLowerCase().includes(domain.toLowerCase()) ||
      rb.content.toLowerCase().includes(domain.toLowerCase()) ||
      raw_text.toLowerCase().includes(rb.space_key.toLowerCase())
    ) || runbooksDatabase[0];

    // Check if API key exists for AI processing, else fallback to standard structured response
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      cacheHits += 1;
      const prompt = `You are a Lead SRE Channel Worker Agent for the '${domain}' operational domain in Slack channel '${channel_name}'.
Analyze this raw automated Slack alert:
"${raw_text}"

Confluence Runbook Knowledge Base Context Found:
Title: ${matchedRunbook.title}
Content: ${matchedRunbook.content}

Evaluate if this alert is actionable or noise/spam. Extract key entities (service, environment, metric, error_code). Assign severity (P1-P4). Provide concise incident summary and step-by-step remediation commands derived from the runbook.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an automated Channel Agent in a production SRE system. Output strict JSON matching the schema.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              is_actionable: { type: Type.BOOLEAN },
              severity: { type: Type.STRING, description: "P1, P2, P3, or P4" },
              incident_summary: { type: Type.STRING },
              extracted_entities: {
                type: Type.OBJECT,
                properties: {
                  service: { type: Type.STRING },
                  environment: { type: Type.STRING },
                  metric: { type: Type.STRING },
                  error_code: { type: Type.STRING },
                  raw_timestamp: { type: Type.STRING }
                },
                required: ["service", "environment"]
              },
              recommended_actions: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              confidence_score: { type: Type.NUMBER }
            },
            required: ["is_actionable", "severity", "incident_summary", "extracted_entities", "recommended_actions", "confidence_score"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      return res.json({
        alert_id: alert_id || `ALT-${Math.floor(Math.random() * 900000 + 100000)}`,
        channel_id: channel_id || "C0801DB_ALERTS",
        channel_name: channel_name || "#alerts-database",
        domain: domain || "database",
        is_actionable: parsed.is_actionable ?? true,
        severity: parsed.severity || "P1",
        incident_summary: parsed.incident_summary || "Automated alert evaluation completed.",
        extracted_entities: parsed.extracted_entities || {
          service: "postgres-db",
          environment: "production",
          metric: "connection_pool_saturation",
          error_code: "PGERROR-53300",
          raw_timestamp: event_time || new Date().toISOString()
        },
        recommended_actions: parsed.recommended_actions || [
          "1. Check active connections in PostgreSQL.",
          "2. Terminate dangling idle backends.",
          "3. Scale PgBouncer deployment."
        ],
        confidence_score: parsed.confidence_score || 0.96,
        confluence_reference_urls: [matchedRunbook.url],
        raw_text
      });
    }

    // Fallback simulation when no API key configured
    cacheHits += 1;
    const isNoise = raw_text.toLowerCase().includes("backup completed") || raw_text.toLowerCase().includes("routine health check");

    return res.json({
      alert_id: alert_id || `ALT-${Math.floor(Math.random() * 900000 + 100000)}`,
      channel_id: channel_id || "C0801DB_ALERTS",
      channel_name: channel_name || "#alerts-database",
      domain: domain || "database",
      is_actionable: !isNoise,
      severity: isNoise ? "P4" : (raw_text.toLowerCase().includes("critical") ? "P1" : "P2"),
      incident_summary: isNoise
        ? "Informational notification. Dismissed as non-actionable routine noise."
        : `High priority alert in ${domain} domain on ${raw_text.includes("staging") ? "staging" : "production"}.`,
      extracted_entities: {
        service: domain === "database" ? "postgres-db" : (domain === "kubernetes" ? "k8s-ingress-controller" : "payment-gateway"),
        environment: raw_text.includes("staging") ? "staging" : "production",
        metric: domain === "database" ? "max_connections_exceeded" : "http_5xx_rate",
        error_code: domain === "database" ? "PGERROR-53300" : "HTTP-503",
        raw_timestamp: event_time || new Date().toISOString()
      },
      recommended_actions: [
        `1. Inspect ${domain} system state and verify active connections.`,
        `2. Check Confluence Runbook [${matchedRunbook.page_id}] for emergency steps.`,
        "3. Scale pods or terminate hanging transactions if threshold > 90%."
      ],
      confidence_score: 0.94,
      confluence_reference_urls: [matchedRunbook.url],
      raw_text
    });
  } catch (err: any) {
    console.error("Error evaluating alert:", err);
    res.status(500).json({ error: err.message });
  }
});

// Endpoint: Correlate Multiple Channel Alerts into Master Shift Engineer Briefing
app.post("/api/correlate-incidents", async (req: Request, res: Response) => {
  try {
    const { evaluations } = req.body;

    if (!evaluations || !Array.isArray(evaluations) || evaluations.length === 0) {
      return res.status(400).json({ error: "No evaluations provided for correlation" });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
      const prompt = `You are the Master Orchestrator Agent in an automated incident response system.
Analyze these ${evaluations.length} evaluated alerts received across different Slack channels within a 3-minute correlation window:
${JSON.stringify(evaluations, null, 2)}

Identify if there is a single cascading root cause (e.g. database failure causing payment timeouts).
Group them into 1 master incident.
Determine:
1. Title
2. Root cause domain
3. Primary affected service
4. Highest severity (P1-P4)
5. Synthesized summary explaining root cause and downstream cascading effects
6. Step-by-step remediation commands ordered by priority
7. Slack Block Kit JSON structure formatting a Shift Engineer Briefing.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are the Master Incident Orchestrator. Output strict JSON matching the schema.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              incident_id: { type: Type.STRING },
              title: { type: Type.STRING },
              root_cause_domain: { type: Type.STRING },
              root_service: { type: Type.STRING },
              max_severity: { type: Type.STRING },
              synthesized_summary: { type: Type.STRING },
              combined_remediation_steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["incident_id", "title", "root_cause_domain", "root_service", "max_severity", "synthesized_summary", "combined_remediation_steps"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      const channels = Array.from(new Set(evaluations.map((e: any) => e.channel_name)));
      const alertIds = evaluations.map((e: any) => e.alert_id);
      const confluenceLinks = Array.from(new Set(evaluations.flatMap((e: any) => e.confluence_reference_urls || [])));

      const incident = {
        incident_id: parsed.incident_id || `INC-2026-${Math.floor(Math.random() * 9000 + 1000)}`,
        title: parsed.title || "Cascading Outage Correlated across Channels",
        root_cause_domain: parsed.root_cause_domain || "database",
        root_service: parsed.root_service || "postgres-db",
        max_severity: parsed.max_severity || "P1",
        affected_channels: channels,
        correlated_alert_ids: alertIds,
        synthesized_summary: parsed.synthesized_summary || "Database connection pool exhaustion caused downstream API timeouts.",
        combined_remediation_steps: parsed.combined_remediation_steps || [
          "1. SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'idle';",
          "2. kubectl scale deployment/pgbouncer --replicas=4 -n database",
          "3. Verify payment gateway circuit breaker reset"
        ],
        confluence_links: confluenceLinks,
        timestamp: new Date().toISOString()
      };

      return res.json({ incident });
    }

    // Default Correlation fallback
    const channels = Array.from(new Set(evaluations.map((e: any) => e.channel_name)));
    const alertIds = evaluations.map((e: any) => e.alert_id);
    const dbAlert = evaluations.find((e: any) => e.domain === "database");

    const incident = {
      incident_id: `INC-2026-${Math.floor(Math.random() * 9000 + 1000)}`,
      title: dbAlert
        ? "PostgreSQL Connection Exhaustion causing Cascading Payment Failure"
        : "Correlated Operational Alert Cluster",
      root_cause_domain: dbAlert ? "database" : evaluations[0].domain,
      root_service: dbAlert ? dbAlert.extracted_entities.service : evaluations[0].extracted_entities.service,
      max_severity: evaluations.some((e: any) => e.severity === "P1") ? "P1" : "P2",
      affected_channels: channels,
      correlated_alert_ids: alertIds,
      synthesized_summary: dbAlert
        ? `Primary root cause detected in Database Domain (${dbAlert.extracted_entities.service}). Connection pool saturation triggered secondary timeouts across ${channels.filter(c => c !== '#alerts-database').join(', ')}.`
        : `Correlated ${evaluations.length} incoming alerts across channels ${channels.join(', ')}.`,
      combined_remediation_steps: [
        "1. Check PostgreSQL connection pool: `SELECT count(*) FROM pg_stat_activity WHERE state = 'active';`",
        "2. Kill dangling idle connections: `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE age(clock_timestamp(), query_start) > interval '5m';`",
        "3. Scale PgBouncer replicas: `kubectl scale deployment/pgbouncer --replicas=4 -n database`",
        "4. Confirm payment gateway latency recovers below 200ms threshold."
      ],
      confluence_links: Array.from(new Set(evaluations.flatMap((e: any) => e.confluence_reference_urls || []))),
      timestamp: new Date().toISOString()
    };

    return res.json({ incident });
  } catch (err: any) {
    console.error("Error correlating incidents:", err);
    res.status(500).json({ error: err.message });
  }
});

// Start Express Server & Vite Development Middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = process.env.PORT || 8080;

  app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
  });
}

startServer();
